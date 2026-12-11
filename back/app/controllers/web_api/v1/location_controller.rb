# frozen_string_literal: true

class WebApi::V1::LocationController < ApplicationController
  skip_before_action :authenticate_user
  skip_after_action :verify_authorized

  NUMBER_REGEX = /\A[-+]?\d+(\.\d+)?\z/

  before_action -> { require_text_params(:input) }, only: :autocomplete
  before_action -> { require_text_params(:address) }, only: :geocode
  before_action -> { require_number_params(:lat, :lng) }, only: :reverse_geocode

  def autocomplete
    render json: raw_json(Location::Service.new.autocomplete(params[:input], params[:language]))
  end

  def geocode
    render json: raw_json(Location::Service.new.geocode(params[:address], params[:language]))
  end

  def reverse_geocode
    render json: raw_json(Location::Service.new.reverse_geocode(params[:lat], params[:lng], params[:language]))
  end

  private

  def require_text_params(*names)
    render_invalid_params(names.reject { |name| params[name].is_a?(String) && params[name].present? })
  end

  def require_number_params(*names)
    render_invalid_params(names.reject { |name| params[name].is_a?(String) && NUMBER_REGEX.match?(params[name]) })
  end

  def render_invalid_params(invalid_names)
    return if invalid_names.empty?

    errors = invalid_names.index_with { [{ error: 'invalid' }] }
    render json: { errors: errors }, status: :unprocessable_entity
  end
end
