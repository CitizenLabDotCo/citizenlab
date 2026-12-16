# frozen_string_literal: true

require 'rails_helper'
require 'zip'

# The Power BI files we ship hard-code the endpoints and column names they expect
# from the public API, so a renamed or dropped field breaks them on the
# customer's next refresh rather than in CI. These specs pin both files to the
# serializers: a failure means either keeping the field in the payload, or
# updating and reshipping the files.
describe 'Power BI files' do # rubocop:disable RSpec/DescribeClass
  # Query name in the file => serializer that renders its endpoint, or the list of
  # fields an endpoint without a serializer returns.
  def serializers
    {
      'baskets' => PublicApi::V2::BasketSerializer,
      'basket_ideas' => PublicApi::V2::BasketIdeaSerializer,
      'comments' => PublicApi::V2::CommentSerializer,
      'custom_field_answers' => PublicApi::V2::CustomFieldAnswerSerializer,
      'custom_field_answer_options' => PublicApi::V2::CustomFieldAnswerSerializer, # built in Power BI from custom_field_answers: one row per chosen option
      'custom_field_matrix_statements' => PublicApi::V2::CustomFieldMatrixStatementSerializer,
      'custom_field_options' => PublicApi::V2::CustomFieldOptionSerializer,
      'custom_fields' => PublicApi::V2::CustomFieldSerializer,
      'email_campaigns' => PublicApi::V2::EmailCampaignSerializer,
      'email_campaign_deliveries' => PublicApi::V2::EmailCampaignDeliverySerializer,
      'event_attendances' => PublicApi::V2::EventAttendanceSerializer,
      'events' => PublicApi::V2::EventSerializer,
      'idea_phases' => PublicApi::V2::IdeaPhaseSerializer,
      'idea_topics' => PublicApi::V2::IdeaTopicSerializer,
      'ideas' => PublicApi::V2::IdeaSerializer,
      'phases' => PublicApi::V2::PhaseSerializer,
      'project_folders' => PublicApi::V2::ProjectFolders::FolderSerializer,
      'project_topics' => PublicApi::V2::ProjectTopicSerializer,
      'projects' => PublicApi::V2::ProjectSerializer,
      'reactions' => PublicApi::V2::ReactionSerializer,
      'topics' => PublicApi::V2::TopicSerializer,
      'traffic_sources' => PublicApi::V2::Insights::TrafficSourcesController::COLUMNS,
      'users' => PublicApi::V2::UserSerializer,
      'volunteering_causes' => PublicApi::V2::VolunteeringCauseSerializer,
      'volunteering_volunteers' => PublicApi::V2::VolunteeringVolunteerSerializer
    }
  end

  # Columns the queries build themselves, so they have no API counterpart:
  # ApiGET stamps every row with data_refreshed_at, the queries duplicate a
  # timestamp into a date column for the Calendar relationships, and
  # custom_field_answers splits the scalar answer values into typed columns.
  def local_columns
    %w[data_refreshed_at created_at_date registration_completed_at_date value_text value_number value_boolean]
  end

  def power_bi_dir
    PublicApi::Engine.root.join('files/power_bi')
  end

  # Each query declares its columns twice: in the empty-table fallback used when
  # the endpoint returns no rows, and in the type conversions. Both have to hold.
  def declared_columns(expression)
    fallback = expression[/(?:otherwise|else)\s+#table\(\{(.*?)\}\s*,\s*\{\}\)/m, 1].to_s.scan(/"([^"]+)"/).flatten
    typed = expression.scan(/\{"([^"]+)",\s*(?:type\s+\w+|Int64\.Type)\}/).flatten
    (fallback + typed).uniq
  end

  # { query name => M expression }, for the queries that read the public API.
  def api_queries(document)
    document.split("\nshared ").drop(1).filter_map do |chunk|
      name, expression = chunk.split(' =', 2)
      [name.strip, expression] if expression.include?('ApiGET(')
    end.to_h
  end

  def dataflow
    @dataflow ||= JSON.parse(File.read(power_bi_dir.join('dataflow.json')))
  end

  def dataflow_queries
    api_queries(dataflow.dig('pbi:mashup', 'document'))
  end

  # The .pbit keeps the same M in its model partitions (DataModelSchema, UTF-16LE
  # JSON inside the zip) and in the Power Query editor's copy (UnappliedChanges).
  def report_model
    @report_model ||= Zip::File.open(power_bi_dir.join('report.pbit')) do |zip|
      JSON.parse(zip.read('DataModelSchema').force_encoding('UTF-16LE').encode('UTF-8'))
    end
  end

  def report_queries
    report_model.dig('model', 'tables').filter_map do |table|
      expression = table.dig('partitions', 0, 'source', 'expression')
      next if expression.blank?

      expression = Array(expression).join("\n")
      [table['name'], expression] if expression.include?('ApiGET(')
    end.to_h
  end

  { 'report.pbit' => :report_queries, 'dataflow.json' => :dataflow_queries }.each do |file, loader|
    context file do
      let(:queries) { public_send(loader) }

      it 'only loads endpoints the public API still routes' do
        queries.each_value do |expression|
          endpoint = expression[%r{ApiGET\("([a-z_/]+)"\)}, 1]
          route = "/api/v2/#{endpoint}"

          expect { Rails.application.routes.recognize_path(route, method: :get) }
            .not_to raise_error, "#{file} requests #{route}, which the API no longer routes"
        end
      end

      it 'only loads fields the serializers still expose' do
        queries.each do |name, expression|
          serializer = serializers.fetch(name) do
            raise "#{file} has a query named #{name} that this spec does not know about - " \
                  'add it to `serializers` (or remove the query if its endpoint is gone)'
          end

          exposed = serializer.is_a?(Array) ? serializer : serializer._attributes.map(&:to_s)
          missing = declared_columns(expression) - exposed - local_columns

          expect(missing).to be_empty,
            "#{file}: the #{name} query loads #{missing.join(', ')}, which #{serializer} no longer exposes. " \
            'Renaming or dropping a public API field breaks the refresh for every customer running the ' \
            'shipped file, so either keep the field in the payload or update and reship both Power BI files.'
        end
      end

      # The catch re-raises errors, so it must let an empty collection through: reading
      # the first row of no rows fails too, and that would fail the whole refresh.
      it 'loads an empty collection as an empty table' do
        queries.each do |name, expression|
          expect(expression).to include('not List.IsEmpty(List.RemoveNulls(Table.ExpandListColumn(Source, "Column1")[Column1]))'),
            "#{file}: the #{name} query's catch has no check for an empty result"
        end
      end
    end
  end

  it 'declares the same columns in both files' do
    shared = report_queries.keys & dataflow_queries.keys

    shared.each do |name|
      expect(declared_columns(dataflow_queries.fetch(name)))
        .to match_array(declared_columns(report_queries.fetch(name))),
          "the #{name} query differs between report.pbit and dataflow.json - they are generated from the " \
          'same API and are meant to stay in step'
    end
  end

  it 'describes each dataflow entity with the columns its query returns' do
    dataflow['entities'].each do |entity|
      expression = dataflow_queries[entity['name']]
      next if expression.nil? || entity['name'].end_with?('_custom_fields') # columns vary per tenant

      attributes = entity['attributes'].pluck('name')
      expect(attributes).to match_array(declared_columns(expression)),
        "the #{entity['name']} entity schema does not match what its query returns"
    end
  end
end
