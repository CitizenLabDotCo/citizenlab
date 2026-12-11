# frozen_string_literal: true

class WebApi::V1::InputTopicsController < ApplicationController
  before_action :set_input_topic, except: %i[index create]
  before_action :set_project
  skip_before_action :authenticate_user, only: %i[index show]

  def index
    visible_topics = policy_scope(InputTopic, policy_scope_class: InputTopicPolicy::Scope)
    input_topics = visible_topics.where(project: @project)

    input_topics = input_topics.where(parent_id: params[:parent_id]) if params.key?(:parent_id)
    input_topics = input_topics.where(depth: params[:depth]) if params.key?(:depth)

    # Get filtered ideas for ideas_count sorting. The tags of survey responses
    # are staff data, so they don't count: the order would give them away.
    filter_ideas = policy_scope(Idea).where(project: @project).publicly_visible
    counted_taggings = policy_scope(IdeasInputTopic)

    input_topics =
      case params[:sort]
      when 'custom', nil
        # Return tree structure - roots first, ordered by lft
        input_topics.order(:lft)
      when 'ideas_count'
        input_topics.order_ideas_count(filter_ideas, counted_topics: visible_topics, counted_taggings:)
      when '-ideas_count'
        input_topics.order_ideas_count(filter_ideas, direction: :desc, counted_topics: visible_topics, counted_taggings:)
      else
        raise ApiError.new(:unsupported_sort_parameter, status: 400)
      end

    input_topics = paginate input_topics

    render json: linked_json(
      input_topics,
      WebApi::V1::InputTopicSerializer,
      params: jsonapi_serializer_params,
      include: %i[children parent]
    )
  end

  def show
    render json: WebApi::V1::InputTopicSerializer.new(
      @input_topic,
      params: jsonapi_serializer_params,
      include: [:children]
    ).serializable_hash
  end

  def create
    @input_topic = InputTopic.new
    @input_topic.project = @project
    authorize @input_topic
    @input_topic.assign_attributes permitted_attributes(InputTopic)

    SideFxInputTopicService.new.before_create(@input_topic, current_user)
    if @input_topic.save
      SideFxInputTopicService.new.after_create(@input_topic, current_user)
      render json: WebApi::V1::InputTopicSerializer.new(
        @input_topic,
        params: jsonapi_serializer_params,
        include: [:children]
      ).serializable_hash, status: :created
    else
      render json: { errors: @input_topic.errors.details }, status: :unprocessable_entity
    end
  end

  def update
    @input_topic.assign_attributes permitted_attributes(@input_topic)
    authorize @input_topic

    SideFxInputTopicService.new.before_update(@input_topic, current_user)
    if @input_topic.save
      SideFxInputTopicService.new.after_update(@input_topic, current_user)
      render json: WebApi::V1::InputTopicSerializer.new(
        @input_topic,
        params: jsonapi_serializer_params,
        include: [:children]
      ).serializable_hash, status: :ok
    else
      render json: { errors: @input_topic.errors.details }, status: :unprocessable_entity
    end
  end

  # Move topic within the tree
  # position: 'child' (make child of target), 'left' (move before target), 'right' (move after target), 'root' (make root)
  def move
    SideFxInputTopicService.new.before_update(@input_topic, current_user)

    move_params = permitted_attributes(@input_topic)
    position = move_params[:position]
    target_id = move_params[:target_id]

    success = case position
    when 'child'
      target = InputTopic.find(target_id)
      @input_topic.move_to_child_of(target)
    when 'left'
      target = InputTopic.find(target_id)
      @input_topic.move_to_left_of(target)
    when 'right'
      target = InputTopic.find(target_id)
      @input_topic.move_to_right_of(target)
    when 'root'
      @input_topic.move_to_root
    else
      false
    end

    if success
      SideFxInputTopicService.new.after_update(@input_topic, current_user)
      render json: WebApi::V1::InputTopicSerializer.new(
        @input_topic.reload,
        params: jsonapi_serializer_params,
        include: [:children]
      ).serializable_hash, status: :ok
    else
      render json: { errors: @input_topic.errors.details }, status: :unprocessable_entity
    end
  end

  def destroy
    SideFxInputTopicService.new.before_destroy(@input_topic, current_user)
    if @input_topic.destroy
      SideFxInputTopicService.new.after_destroy(@input_topic, current_user)
      head :ok
    else
      render json: { errors: @input_topic.errors.details }, status: :unprocessable_entity
    end
  end

  # Merges this tag into another tag of the project: its taggings move there,
  # keeping who set them, and this tag is deleted. Renders the kept tag.
  def merge
    into = InputTopic.find(params.require(:input_topic).require(:into_id))
    authorize into, :update?

    InputTopicMergeService.new(user: current_user).merge!(@input_topic, into:)
    render json: WebApi::V1::InputTopicSerializer.new(
      into.reload,
      params: jsonapi_serializer_params,
      include: [:children]
    ).serializable_hash, status: :ok
  rescue InputTopicMergeService::MergeError => e
    render json: { errors: { base: [{ error: e.code }] } }, status: :unprocessable_entity
  end

  private

  def set_project
    @project = if params[:project_id]
      Project.find(params[:project_id])
    else
      @input_topic&.project
    end
  end

  def set_input_topic
    @input_topic = InputTopic.find(params[:id])
    authorize @input_topic
  end
end
