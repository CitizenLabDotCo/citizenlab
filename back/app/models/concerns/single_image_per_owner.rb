# frozen_string_literal: true

# For image models whose owner shows a single image, such as a project's card
# image: creating an image removes the owner's other images.
module SingleImagePerOwner
  extend ActiveSupport::Concern

  class_methods do
    def replaces_other_images_of(owner)
      foreign_key = reflect_on_association(owner).foreign_key

      before_create do
        owner_id = public_send(foreign_key)
        # The lock makes two saves at the same time run one after the other, so
        # the second one removes the first one's image. It is held until commit,
        # so after the upload: a lock on the owner's row would make writes to the
        # owner (an idea touching its project) wait for the upload.
        CitizenLab::LockManager.with_transaction_lock("#{self.class.table_name}/#{owner_id}") do
          self.class.where(foreign_key => owner_id).destroy_all
        end
      end
    end
  end
end
