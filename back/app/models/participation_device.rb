# frozen_string_literal: true

# == Schema Information
#
# Table name: participation_devices
#
#  id             :uuid             not null, primary key
#  trackable_type :string           not null
#  trackable_id   :uuid             not null
#  device_hash    :string           not null
#  device_type    :string
#  browser_name   :string
#  os_name        :string
#  created_at     :datetime         not null
#  updated_at     :datetime         not null
#
# Indexes
#
#  index_participation_devices_on_trackable  (trackable_type,trackable_id) UNIQUE
#
class ParticipationDevice < ApplicationRecord
  TRACKABLE_TYPES = %w[Idea Comment Reaction Basket].freeze

  # Export column key => the attribute it reads, in column order.
  EXPORT_COLUMNS = {
    'participation_device_hash' => :device_hash,
    'participation_device_type' => :device_type,
    'participation_device_browser' => :browser_name,
    'participation_device_os' => :os_name
  }.freeze

  belongs_to :trackable, polymorphic: true

  validates :trackable, presence: true
  validates :trackable_type, inclusion: { in: TRACKABLE_TYPES }
  validates :trackable_id, uniqueness: { scope: :trackable_type }
  validates :device_hash, presence: true

  # The same browser on the same network gets the same hash within a project,
  # whoever is signed in, so that admins can spot one person posting from
  # several accounts. It differs between projects so that a device can't be
  # followed across them. Keyed with a server secret so that the IP can't be
  # recovered by trying every address.
  def self.hash_device(project_id, remote_ip, user_agent)
    keyed_hash(project_id, remote_ip, user_agent)
  end

  # For a participation moved to another project. The IP and user agent are not
  # stored, so the new hash is derived from the old one: participations moved
  # from one device still share a hash, but it won't match that device's other
  # participations in the new project.
  def self.rehash_device(project_id, device_hash)
    keyed_hash('moved', project_id, device_hash)
  end

  def self.keyed_hash(*parts)
    key = Rails.application.key_generator.generate_key('participation_device_hash')
    OpenSSL::HMAC.hexdigest('SHA256', key, parts.join("\n"))
  end
  private_class_method :keyed_hash
end
