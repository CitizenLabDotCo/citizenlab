# frozen_string_literal: true

require 'rails_helper'

describe ContentBuilder::Craftjs::FolderWidgetSpecs do
  # `slice` drops a name it does not find, so a renamed widget would vanish without this.
  it 'names only shared widgets that are actually specified' do
    expect(ContentBuilder::Craftjs::WidgetSpecs::SPECS.keys).to include(*described_class::SHARED_WIDGETS)
  end

  it 'accepts the default folder layout' do
    folder = create(:project_folder)
    craftjs_json = ContentBuilder::LayoutProvisioningService.new.default_folder_craftjs_json(folder)

    errors = ContentBuilder::Craftjs::Validator.new(craftjs_json, widget_specs: described_class::SPECS).errors

    expect(errors).to be_empty
  end
end
