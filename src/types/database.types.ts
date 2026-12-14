export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "achievement_categories": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"achievement_images": {
                  Row: {
                    "achievement_id": string,"alt_text": string | null,"cloudinary_public_id": string,"created_at": string | null,"id": string,"image_url": string,"sort_order": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "achievement_id": string,"alt_text"?: string | null,"cloudinary_public_id": string,"created_at"?: string | null,"id"?: string,"image_url": string,"sort_order"?: number | null
                  }
                  Update: {
                    "achievement_id"?: string,"alt_text"?: string | null,"cloudinary_public_id"?: string,"created_at"?: string | null,"id"?: string,"image_url"?: string,"sort_order"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "achievement_images_achievement_id_fkey"
      columns: ["achievement_id"]
isOneToOne: false
      referencedRelation: "achievements"
      referencedColumns: ["id"]
    }
                  ]
                },"achievements": {
                  Row: {
                    "achievement_date": string | null,"awarding_body": string | null,"category_id": string | null,"cloudinary_public_id": string | null,"cover_image_url": string | null,"created_at": string | null,"description": string | null,"id": string,"is_featured": boolean | null,"is_published": boolean | null,"recipient_name": string | null,"recognition_details": string | null,"service_id": string | null,"sort_order": number | null,"supporting_text": string | null,"title": string,"updated_at": string | null,"year": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "achievement_date"?: string | null,"awarding_body"?: string | null,"category_id"?: string | null,"cloudinary_public_id"?: string | null,"cover_image_url"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"recipient_name"?: string | null,"recognition_details"?: string | null,"service_id"?: string | null,"sort_order"?: number | null,"supporting_text"?: string | null,"title": string,"updated_at"?: string | null,"year"?: number | null
                  }
                  Update: {
                    "achievement_date"?: string | null,"awarding_body"?: string | null,"category_id"?: string | null,"cloudinary_public_id"?: string | null,"cover_image_url"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"recipient_name"?: string | null,"recognition_details"?: string | null,"service_id"?: string | null,"sort_order"?: number | null,"supporting_text"?: string | null,"title"?: string,"updated_at"?: string | null,"year"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "achievements_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "achievement_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "achievements_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_enquiries": {
                  Row: {
                    "admin_notes": string | null,"created_at": string | null,"customer_name": string,"email": string | null,"id": string,"message": string,"phone_number": string,"status": string | null,"subject": string | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notes"?: string | null,"created_at"?: string | null,"customer_name": string,"email"?: string | null,"id"?: string,"message": string,"phone_number": string,"status"?: string | null,"subject"?: string | null,"updated_at"?: string | null
                  }
                  Update: {
                    "admin_notes"?: string | null,"created_at"?: string | null,"customer_name"?: string,"email"?: string | null,"id"?: string,"message"?: string,"phone_number"?: string,"status"?: string | null,"subject"?: string | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"costume_categories": {
                  Row: {
                    "cloudinary_public_id": string | null,"collection_type": string | null,"created_at": string | null,"description": string | null,"id": string,"image_url": string | null,"is_active": boolean | null,"name": string,"slug": string,"sort_order": number | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cloudinary_public_id"?: string | null,"collection_type"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_url"?: string | null,"is_active"?: boolean | null,"name": string,"slug": string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Update: {
                    "cloudinary_public_id"?: string | null,"collection_type"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_url"?: string | null,"is_active"?: boolean | null,"name"?: string,"slug"?: string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"costume_enquiries": {
                  Row: {
                    "admin_notes": string | null,"age": number | null,"costume_id": string | null,"created_at": string | null,"customer_name": string,"event_type": string | null,"gender": string | null,"id": string,"phone_number": string,"rental_end_date": string,"rental_start_date": string,"requirements": string | null,"status": string | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "admin_notes"?: string | null,"age"?: number | null,"costume_id"?: string | null,"created_at"?: string | null,"customer_name": string,"event_type"?: string | null,"gender"?: string | null,"id"?: string,"phone_number": string,"rental_end_date": string,"rental_start_date": string,"requirements"?: string | null,"status"?: string | null,"updated_at"?: string | null
                  }
                  Update: {
                    "admin_notes"?: string | null,"age"?: number | null,"costume_id"?: string | null,"created_at"?: string | null,"customer_name"?: string,"event_type"?: string | null,"gender"?: string | null,"id"?: string,"phone_number"?: string,"rental_end_date"?: string,"rental_start_date"?: string,"requirements"?: string | null,"status"?: string | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "costume_enquiries_costume_id_fkey"
      columns: ["costume_id"]
isOneToOne: false
      referencedRelation: "costumes"
      referencedColumns: ["id"]
    }
                  ]
                },"costume_images": {
                  Row: {
                    "alt_text": string | null,"cloudinary_public_id": string,"costume_id": string,"created_at": string | null,"id": string,"image_url": string,"is_primary": boolean | null,"sort_order": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"cloudinary_public_id": string,"costume_id": string,"created_at"?: string | null,"id"?: string,"image_url": string,"is_primary"?: boolean | null,"sort_order"?: number | null
                  }
                  Update: {
                    "alt_text"?: string | null,"cloudinary_public_id"?: string,"costume_id"?: string,"created_at"?: string | null,"id"?: string,"image_url"?: string,"is_primary"?: boolean | null,"sort_order"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "costume_images_costume_id_fkey"
      columns: ["costume_id"]
isOneToOne: false
      referencedRelation: "costumes"
      referencedColumns: ["id"]
    }
                  ]
                },"costumes": {
                  Row: {
                    "age_group": string | null,"availability_status": string | null,"category_id": string,"cloudinary_public_id": string | null,"cover_image_url": string | null,"created_at": string | null,"custom_fields": NonNullable<Json>,"description": string | null,"gender": string | null,"id": string,"is_featured": boolean | null,"is_published": boolean | null,"name": string,"size_details": string | null,"slug": string,"sort_order": number | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "age_group"?: string | null,"availability_status"?: string | null,"category_id": string,"cloudinary_public_id"?: string | null,"cover_image_url"?: string | null,"created_at"?: string | null,"custom_fields"?: NonNullable<Json>,"description"?: string | null,"gender"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"name": string,"size_details"?: string | null,"slug": string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Update: {
                    "age_group"?: string | null,"availability_status"?: string | null,"category_id"?: string,"cloudinary_public_id"?: string | null,"cover_image_url"?: string | null,"created_at"?: string | null,"custom_fields"?: NonNullable<Json>,"description"?: string | null,"gender"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"name"?: string,"size_details"?: string | null,"slug"?: string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "costumes_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "costume_categories"
      referencedColumns: ["id"]
    }
                  ]
                },"developer_profile": {
                  Row: {
                    "banner_cloudinary_public_id": string | null,"banner_image_url": string | null,"bio": string | null,"clients_count": number | null,"cloudinary_public_id": string | null,"contact_link": string | null,"created_at": string | null,"designation": string | null,"experience": string | null,"full_name": string,"headline": string | null,"id": string,"institution": string | null,"is_published": boolean | null,"profile_image_url": string | null,"qualification": string | null,"skills": (string)[] | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "banner_cloudinary_public_id"?: string | null,"banner_image_url"?: string | null,"bio"?: string | null,"clients_count"?: number | null,"cloudinary_public_id"?: string | null,"contact_link"?: string | null,"created_at"?: string | null,"designation"?: string | null,"experience"?: string | null,"full_name": string,"headline"?: string | null,"id"?: string,"institution"?: string | null,"is_published"?: boolean | null,"profile_image_url"?: string | null,"qualification"?: string | null,"skills"?: (string)[] | null,"updated_at"?: string | null
                  }
                  Update: {
                    "banner_cloudinary_public_id"?: string | null,"banner_image_url"?: string | null,"bio"?: string | null,"clients_count"?: number | null,"cloudinary_public_id"?: string | null,"contact_link"?: string | null,"created_at"?: string | null,"designation"?: string | null,"experience"?: string | null,"full_name"?: string,"headline"?: string | null,"id"?: string,"institution"?: string | null,"is_published"?: boolean | null,"profile_image_url"?: string | null,"qualification"?: string | null,"skills"?: (string)[] | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"gallery_categories": {
                  Row: {
                    "created_at": string | null,"description": string | null,"id": string,"is_active": boolean | null,"name": string,"slug": string,"sort_order": number | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean | null,"name": string,"slug": string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string | null,"description"?: string | null,"id"?: string,"is_active"?: boolean | null,"name"?: string,"slug"?: string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"gallery_items": {
                  Row: {
                    "alt_text": string | null,"category_id": string | null,"cloudinary_public_id": string,"created_at": string | null,"description": string | null,"id": string,"image_url": string,"is_featured": boolean | null,"is_published": boolean | null,"sort_order": number | null,"title": string | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"category_id"?: string | null,"cloudinary_public_id": string,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_url": string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"sort_order"?: number | null,"title"?: string | null,"updated_at"?: string | null
                  }
                  Update: {
                    "alt_text"?: string | null,"category_id"?: string | null,"cloudinary_public_id"?: string,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_url"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"sort_order"?: number | null,"title"?: string | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "gallery_items_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "gallery_categories"
      referencedColumns: ["id"]
    }
                  ]
                },"homepage_banners": {
                  Row: {
                    "button_link": string | null,"button_text": string | null,"cloudinary_public_id": string | null,"created_at": string | null,"description": string | null,"id": string,"image_alt_text": string | null,"image_url": string | null,"is_active": boolean | null,"seo_description": string | null,"seo_title": string | null,"sort_order": number | null,"subtitle": string | null,"title": string,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "button_link"?: string | null,"button_text"?: string | null,"cloudinary_public_id"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_alt_text"?: string | null,"image_url"?: string | null,"is_active"?: boolean | null,"seo_description"?: string | null,"seo_title"?: string | null,"sort_order"?: number | null,"subtitle"?: string | null,"title": string,"updated_at"?: string | null
                  }
                  Update: {
                    "button_link"?: string | null,"button_text"?: string | null,"cloudinary_public_id"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_alt_text"?: string | null,"image_url"?: string | null,"is_active"?: boolean | null,"seo_description"?: string | null,"seo_title"?: string | null,"sort_order"?: number | null,"subtitle"?: string | null,"title"?: string,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"homepage_sections": {
                  Row: {
                    "cloudinary_public_id": string | null,"created_at": string | null,"description": string | null,"id": string,"image_alt_text": string | null,"image_url": string | null,"is_visible": boolean | null,"section_key": string,"seo_description": string | null,"seo_title": string | null,"sort_order": number | null,"subtitle": string | null,"title": string | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cloudinary_public_id"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_alt_text"?: string | null,"image_url"?: string | null,"is_visible"?: boolean | null,"section_key": string,"seo_description"?: string | null,"seo_title"?: string | null,"sort_order"?: number | null,"subtitle"?: string | null,"title"?: string | null,"updated_at"?: string | null
                  }
                  Update: {
                    "cloudinary_public_id"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_alt_text"?: string | null,"image_url"?: string | null,"is_visible"?: boolean | null,"section_key"?: string,"seo_description"?: string | null,"seo_title"?: string | null,"sort_order"?: number | null,"subtitle"?: string | null,"title"?: string | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"image_adjustments": {
                  Row: {
                    "adjustments": Json,"cloudinary_public_id": string,"created_at": string,"id": string,"original_url": string,"placement_key": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "adjustments"?: Json,"cloudinary_public_id": string,"created_at"?: string,"id"?: string,"original_url": string,"placement_key": string,"updated_at"?: string
                  }
                  Update: {
                    "adjustments"?: Json,"cloudinary_public_id"?: string,"created_at"?: string,"id"?: string,"original_url"?: string,"placement_key"?: string,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"leadership_profiles": {
                  Row: {
                    "biography": string | null,"cloudinary_public_id": string | null,"created_at": string | null,"designation": string,"experience": string | null,"full_name": string,"id": string,"image_url": string | null,"is_active": boolean | null,"sort_order": number | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "biography"?: string | null,"cloudinary_public_id"?: string | null,"created_at"?: string | null,"designation": string,"experience"?: string | null,"full_name": string,"id"?: string,"image_url"?: string | null,"is_active"?: boolean | null,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Update: {
                    "biography"?: string | null,"cloudinary_public_id"?: string | null,"created_at"?: string | null,"designation"?: string,"experience"?: string | null,"full_name"?: string,"id"?: string,"image_url"?: string | null,"is_active"?: boolean | null,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"service_categories": {
                  Row: {
                    "cloudinary_public_id": string | null,"created_at": string | null,"description": string | null,"id": string,"image_url": string | null,"is_active": boolean | null,"name": string,"slug": string,"sort_order": number | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cloudinary_public_id"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_url"?: string | null,"is_active"?: boolean | null,"name": string,"slug": string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Update: {
                    "cloudinary_public_id"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"image_url"?: string | null,"is_active"?: boolean | null,"name"?: string,"slug"?: string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"service_images": {
                  Row: {
                    "alt_text": string | null,"cloudinary_public_id": string,"created_at": string | null,"id": string,"image_url": string,"is_primary": boolean | null,"service_id": string,"sort_order": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"cloudinary_public_id": string,"created_at"?: string | null,"id"?: string,"image_url": string,"is_primary"?: boolean | null,"service_id": string,"sort_order"?: number | null
                  }
                  Update: {
                    "alt_text"?: string | null,"cloudinary_public_id"?: string,"created_at"?: string | null,"id"?: string,"image_url"?: string,"is_primary"?: boolean | null,"service_id"?: string,"sort_order"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "service_images_service_id_fkey"
      columns: ["service_id"]
isOneToOne: false
      referencedRelation: "services"
      referencedColumns: ["id"]
    }
                  ]
                },"services": {
                  Row: {
                    "about_cloudinary_public_id": string | null,"about_image_alt": string | null,"about_image_url": string | null,"benefits": (string)[],"category_id": string,"cloudinary_public_id": string | null,"cover_image_alt": string | null,"cover_image_url": string | null,"created_at": string | null,"description": string | null,"feature_highlights": NonNullable<Json>,"hero_description": string | null,"id": string,"is_featured": boolean | null,"is_published": boolean | null,"learning_details": string | null,"name": string,"seo_description": string | null,"seo_title": string | null,"short_description": string | null,"slug": string,"sort_order": number | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "about_cloudinary_public_id"?: string | null,"about_image_alt"?: string | null,"about_image_url"?: string | null,"benefits"?: (string)[],"category_id": string,"cloudinary_public_id"?: string | null,"cover_image_alt"?: string | null,"cover_image_url"?: string | null,"created_at"?: string | null,"description"?: string | null,"feature_highlights"?: NonNullable<Json>,"hero_description"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"learning_details"?: string | null,"name": string,"seo_description"?: string | null,"seo_title"?: string | null,"short_description"?: string | null,"slug": string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Update: {
                    "about_cloudinary_public_id"?: string | null,"about_image_alt"?: string | null,"about_image_url"?: string | null,"benefits"?: (string)[],"category_id"?: string,"cloudinary_public_id"?: string | null,"cover_image_alt"?: string | null,"cover_image_url"?: string | null,"created_at"?: string | null,"description"?: string | null,"feature_highlights"?: NonNullable<Json>,"hero_description"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"learning_details"?: string | null,"name"?: string,"seo_description"?: string | null,"seo_title"?: string | null,"short_description"?: string | null,"slug"?: string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "services_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "service_categories"
      referencedColumns: ["id"]
    }
                  ]
                },"site_settings": {
                  Row: {
                    "about_description": string | null,"address": string | null,"created_at": string | null,"email": string | null,"facebook_url": string | null,"google_maps_url": string | null,"id": string,"instagram_url": string | null,"logo_url": string | null,"phone_number": string | null,"site_name": string,"updated_at": string | null,"whatsapp_number": string | null,"youtube_url": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "about_description"?: string | null,"address"?: string | null,"created_at"?: string | null,"email"?: string | null,"facebook_url"?: string | null,"google_maps_url"?: string | null,"id"?: string,"instagram_url"?: string | null,"logo_url"?: string | null,"phone_number"?: string | null,"site_name"?: string,"updated_at"?: string | null,"whatsapp_number"?: string | null,"youtube_url"?: string | null
                  }
                  Update: {
                    "about_description"?: string | null,"address"?: string | null,"created_at"?: string | null,"email"?: string | null,"facebook_url"?: string | null,"google_maps_url"?: string | null,"id"?: string,"instagram_url"?: string | null,"logo_url"?: string | null,"phone_number"?: string | null,"site_name"?: string,"updated_at"?: string | null,"whatsapp_number"?: string | null,"youtube_url"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"video_categories": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"videos": {
                  Row: {
                    "category": string | null,"category_id": string | null,"created_at": string | null,"description": string | null,"id": string,"is_featured": boolean | null,"is_published": boolean | null,"sort_order": number | null,"thumbnail_cloudinary_public_id": string | null,"thumbnail_url": string | null,"title": string,"updated_at": string | null,"youtube_url": string,"youtube_video_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"category_id"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"sort_order"?: number | null,"thumbnail_cloudinary_public_id"?: string | null,"thumbnail_url"?: string | null,"title": string,"updated_at"?: string | null,"youtube_url": string,"youtube_video_id"?: string | null
                  }
                  Update: {
                    "category"?: string | null,"category_id"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"sort_order"?: number | null,"thumbnail_cloudinary_public_id"?: string | null,"thumbnail_url"?: string | null,"title"?: string,"updated_at"?: string | null,"youtube_url"?: string,"youtube_video_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "videos_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "video_categories"
      referencedColumns: ["id"]
    }
                  ]
                },"wedding_planner_content": {
                  Row: {
                    "cta_button_text": string,"cta_description": string,"cta_heading": string,"hero_cloudinary_public_id": string | null,"hero_description": string,"hero_highlights": NonNullable<Json>,"hero_image_url": string | null,"hero_subtitle": string,"hero_title": string,"highlights_heading": string,"id": boolean,"section_visibility": NonNullable<Json>,"services_description": string,"services_heading": string,"updated_at": string,"why_heading": string,"why_items": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "cta_button_text"?: string,"cta_description"?: string,"cta_heading"?: string,"hero_cloudinary_public_id"?: string | null,"hero_description"?: string,"hero_highlights"?: NonNullable<Json>,"hero_image_url"?: string | null,"hero_subtitle"?: string,"hero_title"?: string,"highlights_heading"?: string,"id"?: boolean,"section_visibility"?: NonNullable<Json>,"services_description"?: string,"services_heading"?: string,"updated_at"?: string,"why_heading"?: string,"why_items"?: NonNullable<Json>
                  }
                  Update: {
                    "cta_button_text"?: string,"cta_description"?: string,"cta_heading"?: string,"hero_cloudinary_public_id"?: string | null,"hero_description"?: string,"hero_highlights"?: NonNullable<Json>,"hero_image_url"?: string | null,"hero_subtitle"?: string,"hero_title"?: string,"highlights_heading"?: string,"id"?: boolean,"section_visibility"?: NonNullable<Json>,"services_description"?: string,"services_heading"?: string,"updated_at"?: string,"why_heading"?: string,"why_items"?: NonNullable<Json>
                  }
                  Relationships: [
                    
                  ]
                },"wedding_planner_highlights": {
                  Row: {
                    "alt_text": string | null,"caption": string | null,"cloudinary_public_id": string,"created_at": string,"id": string,"image_url": string,"is_published": boolean,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"caption"?: string | null,"cloudinary_public_id": string,"created_at"?: string,"id"?: string,"image_url": string,"is_published"?: boolean,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "alt_text"?: string | null,"caption"?: string | null,"cloudinary_public_id"?: string,"created_at"?: string,"id"?: string,"image_url"?: string,"is_published"?: boolean,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"wedding_service_categories": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_active": boolean,"name": string,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name": string,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_active"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"wedding_service_images": {
                  Row: {
                    "alt_text": string | null,"cloudinary_public_id": string,"created_at": string | null,"id": string,"image_url": string,"is_primary": boolean | null,"sort_order": number | null,"wedding_service_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alt_text"?: string | null,"cloudinary_public_id": string,"created_at"?: string | null,"id"?: string,"image_url": string,"is_primary"?: boolean | null,"sort_order"?: number | null,"wedding_service_id": string
                  }
                  Update: {
                    "alt_text"?: string | null,"cloudinary_public_id"?: string,"created_at"?: string | null,"id"?: string,"image_url"?: string,"is_primary"?: boolean | null,"sort_order"?: number | null,"wedding_service_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "wedding_service_images_wedding_service_id_fkey"
      columns: ["wedding_service_id"]
isOneToOne: false
      referencedRelation: "wedding_services"
      referencedColumns: ["id"]
    }
                  ]
                },"wedding_services": {
                  Row: {
                    "category_id": string | null,"cloudinary_public_id": string | null,"cover_image_url": string | null,"created_at": string | null,"description": string | null,"id": string,"is_featured": boolean | null,"is_published": boolean | null,"name": string,"short_description": string | null,"slug": string,"sort_order": number | null,"updated_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "category_id"?: string | null,"cloudinary_public_id"?: string | null,"cover_image_url"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"name": string,"short_description"?: string | null,"slug": string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Update: {
                    "category_id"?: string | null,"cloudinary_public_id"?: string | null,"cover_image_url"?: string | null,"created_at"?: string | null,"description"?: string | null,"id"?: string,"is_featured"?: boolean | null,"is_published"?: boolean | null,"name"?: string,"short_description"?: string | null,"slug"?: string,"sort_order"?: number | null,"updated_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "wedding_services_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "wedding_service_categories"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
