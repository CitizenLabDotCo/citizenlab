# frozen_string_literal: true

require 'rails_helper'

describe BulkImportIdeas::Exporters::IdeaHtmlFormExporter do
  let(:service) { described_class.new phase, 'en', false }

  let(:project) { create(:project, title_multiloc: { en: 'PROJECT' }) }
  let(:phase) { create(:native_survey_phase, project: project, title_multiloc: { en: 'PHASE' }, with_permissions: true) }
  let(:custom_form) { create(:custom_form, participation_context: phase) }
  let!(:page_field) { create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => 'First page' }) }
  let!(:text_field) { create(:custom_field_text, resource: custom_form, required: true, title_multiloc: { 'en' => 'Text field' }) }
  let!(:multiline_field) { create(:custom_field_multiline_text, resource: custom_form, title_multiloc: { 'en' => 'Multiline field' }) }
  let!(:select_field) do
    field = create(:custom_field_select, resource: custom_form, key: 'select_field', title_multiloc: { 'en' => 'Select field' })
    field.options.create!(key: 'single1', title_multiloc: { 'en' => 'Single 1' })
    field.options.create!(key: 'single2', title_multiloc: { 'en' => 'Single 2' })
    field
  end
  let!(:multiselect_field) do
    field = create(:custom_field_multiselect, resource: custom_form, key: 'multiselect_field', title_multiloc: { 'en' => 'Multi select field' })
    field.options.create!(key: 'option1', title_multiloc: { 'en' => 'Option 1' })
    field.options.create!(key: 'option2', title_multiloc: { 'en' => 'Option 2' })
    field
  end
  let!(:ranking_field) do
    field = create(:custom_field_ranking, resource: custom_form, key: 'ranking_field', title_multiloc: { 'en' => 'Ranking field' })
    field.options.create!(key: 'ranking_one', title_multiloc: { 'en' => 'Ranking one' })
    field.options.create!(key: 'ranking_two', title_multiloc: { 'en' => 'Ranking two' })
    field
  end
  let!(:multiselect_image_field) do
    field = create(
      :custom_field_multiselect_image,
      resource: custom_form,
      title_multiloc: { 'en' => 'Select image field' },
      select_count_enabled: true,
      minimum_select_count: 1,
      maximum_select_count: 2
    )
    field.options.create!(title_multiloc: { 'en' => 'Image one' }, image: create(:custom_field_option_image))
    field.options.create!(title_multiloc: { 'en' => 'Image two' }, image: create(:custom_field_option_image))
    field.options.create!(title_multiloc: { 'en' => 'Image three' }, image: create(:custom_field_option_image))
    field
  end
  let!(:matrix_field) do
    field = create(
      :custom_field_matrix_linear_scale,
      resource: custom_form,
      key: 'matrix_field',
      title_multiloc: { 'en' => 'Matrix field' },
      linear_scale_label_1_multiloc: { 'en' => 'Strongly disagree' },
      linear_scale_label_2_multiloc: { 'en' => 'Disagree' },
      linear_scale_label_3_multiloc: { 'en' => 'Neutral' },
      linear_scale_label_4_multiloc: { 'en' => 'Agree' },
      linear_scale_label_5_multiloc: { 'en' => 'Strongly agree' },
      maximum: 5
    )
    field.matrix_statements.create!(title_multiloc: { 'en' => 'Matrix statement one' })
    field.matrix_statements.create!(title_multiloc: { 'en' => 'Matrix statement two' })
    field
  end
  let!(:rating_field) { create(:custom_field_rating, resource: custom_form, key: 'rating_field', title_multiloc: { 'en' => 'Rating field' }) }
  let!(:sentiment_linear_scale_field) { create(:custom_field_sentiment_linear_scale, resource: custom_form, key: 'sentiment_field', title_multiloc: { 'en' => 'Sentiment scale field' }) }
  let!(:map_page) { create(:custom_field_page, page_layout: 'map', resource: custom_form, title_multiloc: { 'en' => 'Map page' }) }
  let!(:multipoint_field) { create(:custom_field_multipoint, resource: custom_form, title_multiloc: { 'en' => 'Multipoint field' }) }
  let!(:line_field) { create(:custom_field_line, resource: custom_form, title_multiloc: { 'en' => 'Line field' }) }
  let!(:polygon_field) { create(:custom_field_polygon, resource: custom_form, title_multiloc: { 'en' => 'Polygon field' }) }
  let!(:end_page_field) { create(:custom_field_form_end_page, resource: custom_form) }

  # User fields
  let_it_be(:checkbox_field) { create(:custom_field_checkbox, resource_type: 'User', title_multiloc: { 'en' => 'Checkbox field' }) }
  let_it_be(:date_field) { create(:custom_field_date, resource_type: 'User', title_multiloc: { 'en' => 'Date field' }) }

  before do
    settings = AppConfiguration.instance.settings
    settings['maps'] = {
      'allowed' => true,
      'enabled' => true,
      'tile_provider' => 'https://api.maptiler.com/maps/basic/{z}/{x}/{y}.png?key=MAP_TILER_KEY',
      'map_center' => { 'lat' => '0', 'long' => '0' },
      'zoom_level' => 2
    }
    AppConfiguration.instance.update!(settings: settings)
  end

  describe 'export' do
    let!(:parsed_html) { Nokogiri::HTML(service.export) }

    it 'returns project & phase as <h1>' do
      expect(parsed_html.css('h1').text).to eq 'PROJECT - PHASE'
    end

    context 'for an ideation phase' do
      let(:phase) { create(:phase, project: project, title_multiloc: { en: 'PHASE' }) }
      let(:custom_form) { create(:custom_form, :with_default_fields, participation_context: project) }
      let!(:text_field) { create(:custom_field_text, resource: custom_form, title_multiloc: { 'en' => 'Private question' }) }
      let!(:multiline_field) do
        create(:custom_field_multiline_text, resource: custom_form, title_multiloc: { 'en' => 'Public question' }, answers_visible_to: 'public')
      end

      it 'marks the questions whose answers are not public' do
        disclaimer = 'This answer will only be shared with moderators, and not to the public.'
        marked, unmarked = parsed_html.css('div#questions div.question').partition { |question| question.text.include?(disclaimer) }
        expect(marked.map { |question| question.css('h3').text }).to include(a_string_including('Private question'))
        expect(unmarked.map { |question| question.css('h3').text }).to include(
          a_string_including('Public question'),
          a_string_including('Title')
        )
      end
    end

    context 'personal data not enabled' do
      it 'does not return a personal data section' do
        expect(parsed_html.css('div#personal-data')).to be_empty
      end
    end

    context 'personal data enabled' do
      let(:service) { described_class.new phase, 'en', true }

      it 'returns personal data fields' do
        personal_data = parsed_html.css('div#personal-data')
        expect(personal_data).to be_present

        expect(personal_data.css('h2').text).to eq 'Personal data'

        fields = personal_data.css('h3').map(&:text)
        expect(fields[0]).to include 'First name(s)'
        expect(fields[1]).to include 'Last name'
        expect(fields[2]).to include 'Email address'
      end
    end

    context 'with a display condition' do
      let(:service) { described_class.new phase, 'en', false, include_logic: true }
      let!(:parsed_html) do
        store_field_logic(multiline_field, { 'display' => { 'all' => [{ 'field' => text_field.id, 'op' => 'present' }] } })
        Nokogiri::HTML(service.export)
      end

      it 'prints it under the title of the question' do
        instruction = parsed_html.css("div##{multiline_field.id} div.display-instruction").text.squish
        expect(instruction).to eq 'Only answer this question if you answered Question 1.'
        expect(parsed_html.css("div##{text_field.id} div.display-instruction")).to be_empty
      end
    end

    context 'questions' do
      let!(:titles) { parsed_html.css('div#questions div.question h3').map(&:text) }

      it 'returns title of all questions' do
        expect(titles[0]).to include 'Text field'
        expect(titles[1]).to include 'Multiline field'
        expect(titles[2]).to include 'Select field'
        expect(titles[3]).to include 'Multi select field'
        expect(titles[4]).to include 'Ranking field'
        expect(titles[5]).to include 'Select image field'
        expect(titles[6]).to include 'Matrix field'
        expect(titles[7]).to include 'Rating field'
        expect(titles[8]).to include 'Sentiment scale field'
        expect(titles[9]).to include 'Multipoint field'
        expect(titles[10]).to include 'Line field'
        expect(titles[11]).to include 'Polygon field'
      end

      it 'shows optional if questions are not required' do
        expect(titles[0]).not_to include '(optional)'
        expect(titles[1]).to include '(optional)'
        expect(titles[2]).to include '(optional)'
        expect(titles[3]).to include '(optional)'
        expect(titles[4]).to include '(optional)'
        expect(titles[5]).to include '(optional)'
        expect(titles[6]).to include '(optional)'
        expect(titles[7]).to include '(optional)'
        expect(titles[8]).to include '(optional)'
        expect(titles[9]).to include '(optional)'
        expect(titles[10]).to include '(optional)'
        expect(titles[11]).to include '(optional)'
      end

      it 'returns page titles' do
        pages = parsed_html.css('div#questions div.page h2').map(&:text)
        expect(pages[0]).to include 'First page'
        expect(pages[1]).to include 'Map page'
      end

      context 'page with description but no title' do
        let!(:page_no_title) { create(:custom_field_page, resource: custom_form, title_multiloc: { 'en' => '' }, description_multiloc: { 'en' => 'Page description without title' }) }

        it 'includes the page description in the export' do
          fresh_service = described_class.new(phase, 'en', false)
          parsed = Nokogiri::HTML(fresh_service.export)
          page = parsed.css("div[id='#{page_no_title.id}']")
          expect(page).to be_present
          expect(page.text).to include 'Page description without title'
        end
      end

      it 'shows 1 line for short text fields' do
        single_line_text = parsed_html.css("[id='#{text_field.id}']")
        expect(single_line_text.count).to eq 1
        expect(single_line_text.css('div.line').count).to eq 1
      end

      it 'shows 7 lines for longer text fields' do
        multiline_text = parsed_html.css("[id='#{multiline_field.id}']")
        expect(multiline_text.count).to eq 1
        expect(multiline_text.css('div.line').count).to eq 7
      end

      it 'shows select field instructions and options' do
        select = parsed_html.css("div##{select_field.id}")
        expect(select.text).to include '*Only choose one option'
        expect(select.text).to include 'Single 1'
        expect(select.text).to include 'Single 2'
      end

      it 'shows multiselect instructions and options' do
        multiselect = parsed_html.css("div##{multiselect_field.id}")
        expect(multiselect.text).to include '*Choose as many as you like'
        expect(multiselect.text).to include 'Option 1'
        expect(multiselect.text).to include 'Option 2'
      end

      it 'shows ranking instructions and options' do
        ranking = parsed_html.css("div##{ranking_field.id}")
        expect(ranking.text).to include 'Please write a number from 1 (most preferred) and 2 (least preferred) in each box. Use each number exactly once.'
        expect(ranking.text).to include 'Ranking one'
        expect(ranking.text).to include 'Ranking two'
      end

      it 'shows multiselect image instructions and options' do
        multiselect_image = parsed_html.css("div##{multiselect_image_field.id}")
        expect(multiselect_image.text).to include '*Choose between 1 and 2 options'
        expect(multiselect_image.text).to include 'Image one'
        expect(multiselect_image.text).to include 'Image two'
        expect(multiselect_image.text).to include 'Image three'
      end

      it 'shows matrix statements and instructions' do
        matrix = parsed_html.css("div##{matrix_field.id}")
        expect(matrix.text).to include 'For each row, mark one circle with a cross to indicate your preference.'
        expect(matrix.text).to include 'Matrix statement one'
        expect(matrix.text).to include 'Matrix statement two'
        expect(matrix.text).to include 'Strongly disagree'
        expect(matrix.text).to include 'Disagree'
        expect(matrix.text).to include 'Neutral'
        expect(matrix.text).to include 'Agree'
        expect(matrix.text).to include 'Strongly agree'
      end

      it 'shows rating field instructions' do
        rating = parsed_html.css("div##{rating_field.id}")
        expect(rating.text).to include 'Rate this by writing a number between 1 (worst) and 5 (best).'
      end

      it 'shows sentiment scale field instructions' do
        sentiment_scale = parsed_html.css("div##{sentiment_linear_scale_field.id}")
        expect(sentiment_scale.text).to include 'Please write a number between 1 and 5.'
        expect(sentiment_scale.text).to include '1 = Strongly disagree, 3 = Neutral, 5 = Strongly agree.'
      end

      it 'shows a map image and instructions for a multipoint field' do
        multipoint = parsed_html.css("div##{multipoint_field.id}")
        expect(multipoint.text).to include 'Please draw an X on the map below for each location you want to add.'
        expect(multipoint.css('img').count).to eq 1
        expect(multipoint.css('img')[0]['src']).to eq 'https://api.maptiler.com/maps/basic/static/0,0,2.0/650x420@2x.png?key=MAP_TILER_KEY&attribution=bottomleft'
      end

      it 'shows a map image and instructions for a line field' do
        line = parsed_html.css("div##{line_field.id}")
        expect(line.text).to include 'Please draw a route on the map below.'
        expect(line.css('img').count).to eq 1
        expect(line.css('img')[0]['src']).to eq 'https://api.maptiler.com/maps/basic/static/0,0,2.0/650x420@2x.png?key=MAP_TILER_KEY&attribution=bottomleft'
      end

      it 'shows a map image and instructions for a polygon field' do
        polygon = parsed_html.css("div##{polygon_field.id}")
        expect(polygon.text).to include 'Please draw a shape on the map below.'
        expect(polygon.css('img').count).to eq 1
        expect(polygon.css('img')[0]['src']).to eq 'https://api.maptiler.com/maps/basic/static/0,0,2.0/650x420@2x.png?key=MAP_TILER_KEY&attribution=bottomleft'
      end

      it 'shows a map image for a map page' do
        page = parsed_html.css("div##{map_page.id}")
        expect(page.css('img').count).to eq 1
        expect(page.css('img')[0]['src']).to eq 'https://api.maptiler.com/maps/basic/static/0,0,2.0/650x420@2x.png?key=MAP_TILER_KEY&attribution=bottomleft'
      end

      it 'shows unsupported if the maptiler is not "maptiler.com"' do
        settings = AppConfiguration.instance.settings
        settings['maps']['tile_provider'] = 'https://api.somethingelse.com?key=MAP_TILER_KEY'
        AppConfiguration.instance.update!(settings: settings)

        new_service = described_class.new phase, 'en', false
        parsed_html = Nokogiri::HTML(new_service.export)
        line = parsed_html.css("div##{line_field.id}")
        expect(line.css('img').count).to eq 0
        expect(line.text).not_to include 'Please draw a route on the map below.'
        expect(line.text).to include 'This field cannot be completed on paper.'
      end
    end

    context 'user_fields_in_form is enabled' do
      let!(:parsed_html) do
        phase.permissions.find_by(action: 'posting_idea').update!(user_fields_in_form: true)
        Nokogiri::HTML(service.export)
      end

      it 'shows checkbox question' do
        checkbox = parsed_html.css("div##{checkbox_field.id}")
        expect(checkbox.text).to include 'Checkbox field'
      end

      it 'shows date question' do
        date_html = parsed_html.css("div##{date_field.id}")
        expect(date_html.text).to include 'Date field'
        expect(date_html.text).to include 'Please write a date in the format YYYY-MM-DD.'
      end
    end
  end

  describe 'form_header' do
    using RSpec::Parameterized::TableSyntax

    where(:print_start_multiloc, :expected_header) do
      {}                                  | :default
      { 'en' => '' }                      | :default
      { 'nl-NL' => '<p>Welkom</p>' }      | :default
      { 'en' => '<p>Custom start</p>' }   | '<p>Custom start</p>'
    end

    with_them do
      before { custom_form.update!(print_start_multiloc: print_start_multiloc) }

      it 'returns the custom start text, or the default header when it is blank for the locale' do
        header = service.send(:form_header)
        if expected_header == :default
          expect(header).to include('<h1>PROJECT - PHASE</h1>')
        else
          expect(header).to eq(expected_header)
        end
      end
    end
  end

  describe 'font_family' do
    let(:font_family) { service.send(:font_family) }

    it 'returns default fonts by default' do
      expect(font_family).to eq "'Public Sans', 'Helvetica Neue', Arial, Helvetica, sans-serif"
    end

    it 'returns custom font name if set' do
      allow(AppConfiguration.instance).to receive(:style).and_return('customFontName' => 'Fonty McFontface')
      expect(font_family).to eq "'Fonty McFontface', 'Public Sans', 'Helvetica Neue', Arial, Helvetica, sans-serif"
    end

    it 'removes characters that can end the CSS string or the style element' do
      allow(AppConfiguration.instance).to receive(:style).and_return(
        'customFontName' => "x'; } </style><script>alert(1)</script>"
      )
      expect(font_family).to eq "'x  /stylescriptalert(1)/script', 'Public Sans', 'Helvetica Neue', Arial, Helvetica, sans-serif"
    end
  end

  describe 'font_config' do
    let(:font_config) { service.send(:font_config) }

    it 'returns nil by default' do
      expect(font_config).to be_nil
    end

    it 'returns font loader config if customFontAdobeId is set' do
      allow(AppConfiguration.instance).to receive(:style).and_return('customFontAdobeId' => 'lord_font_of_fonttown')
      expect(font_config).to eq({
        typekit: {
          id: 'lord_font_of_fonttown'
        }
      }.to_json)
    end
  end

  describe 'font_styles' do
    let(:font_styles) { service.send(:font_styles) }

    before do
      allow(Resolv).to receive(:getaddresses).and_call_original
      allow(Resolv).to receive(:getaddresses).with('example.com').and_return(['93.184.215.14'])
    end

    def stub_custom_font(url)
      allow(AppConfiguration.instance).to receive(:style).and_return(
        'customFontName' => 'Fonty McFontface', 'customFontURL' => url
      )
    end

    it 'returns nothing by default' do
      expect(font_styles).to be_nil
    end

    it 'returns nothing if only customFontURL is set' do
      allow(AppConfiguration.instance).to receive(:style).and_return('customFontURL' => 'http://example.com/fonts.css')
      expect(font_styles).to be_nil
    end

    it 'returns nothing if only customFontName is set' do
      allow(AppConfiguration.instance).to receive(:style).and_return('customFontName' => 'Fonty McFontface')
      expect(font_styles).to be_nil
    end

    it 'returns font styles replaced with base64 encoded versions of the font files' do
      allow(AppConfiguration.instance).to receive(:style).and_return(
        'customFontName' => 'Fonty McFontface',
        'customFontURL' => 'https://example.com/fonts.css'
      )

      stub_request(:get, 'https://example.com/fonts.css').to_return(body: "
        @font-face {
            font-family: 'FontyMcFontFace';
            src:url('/fonts/WOFF/FontyMcFontFace.woff') format('woff');
          }
        @font-face {
          font-family: 'FontyMcFontFaceItalic';
          src:url('/fonts/WOFF/FontyMcFontFaceItalic.woff') format('woff');
        }
      ")
      stub_request(:get, 'https://example.com/fonts/WOFF/FontyMcFontFace.woff').to_return(body: 'NORMAL')
      stub_request(:get, 'https://example.com/fonts/WOFF/FontyMcFontFaceItalic.woff').to_return(body: 'ITALIC')

      expect(font_styles).to eq("
        @font-face {
            font-family: 'FontyMcFontFace';
            src:url('data:font/woff;base64,Tk9STUFM') format('woff');
          }
        @font-face {
          font-family: 'FontyMcFontFaceItalic';
          src:url('data:font/woff;base64,SVRBTElD') format('woff');
        }
      ")
    end

    %w[
      http://169.254.169.254/latest/meta-data/
      http://127.0.0.1:4000/
      http://10.0.0.1/
      http://172.16.0.1:8080/
      http://[::ffff:169.254.169.254]/
    ].each do |url|
      it "does not request the internal address #{url}" do
        stub_custom_font(url)
        request = stub_request(:get, url).to_return(body: 'SECRET')

        expect(font_styles).to be_nil
        expect(request).not_to have_been_requested
      end
    end

    it 'does not request a hostname that resolves to an internal address' do
      allow(Resolv).to receive(:getaddresses).with('rebind.example.com').and_return(['169.254.169.254'])
      stub_custom_font('https://rebind.example.com/fonts.css')
      request = stub_request(:get, 'https://rebind.example.com/fonts.css').to_return(body: 'SECRET')

      expect(font_styles).to be_nil
      expect(request).not_to have_been_requested
    end

    it 'does not follow a redirect to an internal address' do
      stub_custom_font('https://example.com/fonts.css')
      stub_request(:get, 'https://example.com/fonts.css')
        .to_return(status: 302, headers: { 'Location' => 'http://169.254.169.254/latest/meta-data/' })
      request = stub_request(:get, 'http://169.254.169.254/latest/meta-data/').to_return(body: 'SECRET')

      expect(font_styles).to be_nil
      expect(request).not_to have_been_requested
    end

    it 'does not embed a font file from an internal address' do
      stub_custom_font('https://example.com/fonts.css')
      stub_request(:get, 'https://example.com/fonts.css')
        .to_return(body: "@font-face { src: url('http://169.254.169.254/x.woff'); }")
      request = stub_request(:get, 'http://169.254.169.254/x.woff').to_return(body: 'SECRET')

      expect(font_styles).to eq "@font-face { src: url(''); }"
      expect(request).not_to have_been_requested
    end

    it 'embeds a font file when there are spaces around its URL' do
      stub_custom_font('https://example.com/fonts.css')
      stub_request(:get, 'https://example.com/fonts.css').to_return(body: "@font-face { src: url( '/x.woff' ); }")
      stub_request(:get, 'https://example.com/x.woff').to_return(body: 'NORMAL')

      expect(font_styles).to eq "@font-face { src: url('data:font/woff;base64,Tk9STUFM'); }"
    end

    it 'keeps a font that is already embedded' do
      css = "@font-face { src: url('data:font/woff;base64,Tk9STUFM'); }"
      stub_custom_font('https://example.com/fonts.css')
      stub_request(:get, 'https://example.com/fonts.css').to_return(body: css)

      expect(font_styles).to eq css
    end

    it 'returns valid UTF-8 for a CSS file with other bytes' do
      stub_custom_font('https://example.com/fonts.css')
      stub_request(:get, 'https://example.com/fonts.css').to_return(body: "/* \u00E9 \xE9 */".b)

      expect(font_styles).to eq "/* \u00E9 \uFFFD */"
    end

    it 'skips invalid URLs' do
      stub_custom_font('https://example.com/fonts.css')
      stub_request(:get, 'https://example.com/fonts.css').to_return(body: "@font-face { src: url('/not valid.woff'); }")
      expect(font_styles).to eq "@font-face { src: url(''); }"

      stub_custom_font('https://not valid.example.com/fonts.css')
      expect(described_class.new(phase, 'en', false).send(:font_styles)).to be_nil
    end

    it 'does not let the CSS end the style element' do
      stub_custom_font('https://example.com/fonts.css')
      stub_request(:get, 'https://example.com/fonts.css').to_return(body: 'a{}</style><script>alert(1)</script>')

      expect(font_styles).to eq 'a{}<\/style><script>alert(1)<\/script>'
    end

    it 'returns nothing if the CSS file is not available' do
      stub_custom_font('https://example.com/fonts.css')
      stub_request(:get, 'https://example.com/fonts.css').to_return(status: 404, body: 'Not found')
      expect(font_styles).to be_nil

      stub_request(:get, 'https://example.com/fonts.css').to_timeout
      expect(service.send(:font_styles)).to be_nil
    end
  end

  describe 'custom_font_url' do
    it 'returns the existing host in the URL if it is absolute' do
      custom_font_url = service.send(:custom_font_url, 'https://test.com/fonts.css', 'https://other.com')
      expect(custom_font_url.to_s).to eq 'https://test.com/fonts.css'
    end

    it 'returns the URL with the supplied host if it is relative' do
      custom_font_url = service.send(:custom_font_url, '/fonts.css', 'https://other.com')
      expect(custom_font_url.to_s).to eq 'https://other.com/fonts.css'
    end
  end

  describe 'group_fields' do
    it 'groups page fields with their first child question, otherwise each question has its own group' do
      # NOTE: Truncated fields object - only includes what is necessary for the method
      fields = [
        { input_type: 'page' },
        { input_type: 'text_multiloc' },
        { input_type: 'page' },
        { input_type: 'html_multiloc' },
        { input_type: 'page' },
        { input_type: 'image_files' },
        { input_type: 'files' },
        { input_type: 'page' },
        { input_type: 'page' },
        { input_type: 'multiline_text' },
        { input_type: 'text' },
        { input_type: 'page' }
      ]

      expect(service.send(:group_fields, fields)).to eq [
        { input_type: 'page', field_group: { start: true, end: false } },
        { input_type: 'text_multiloc', field_group: { start: false, end: true } },
        { input_type: 'page', field_group: { start: true, end: false } },
        { input_type: 'html_multiloc', field_group: { start: false, end: true } },
        { input_type: 'page', field_group: { start: true, end: false } },
        { input_type: 'image_files', field_group: { start: false, end: true } },
        { input_type: 'files', field_group: { start: true, end: true } },
        { input_type: 'page', field_group: { start: true, end: true } },
        { input_type: 'page', field_group: { start: true, end: false } },
        { input_type: 'multiline_text', field_group: { start: false, end: true } },
        { input_type: 'text', field_group: { start: true, end: true } },
        { input_type: 'page', field_group: { start: true, end: true } }
      ]
    end
  end
end
