export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_search_events: {
        Row: {
          booking_id: string | null
          created_at: string | null
          event_type: string
          experience_id: string | null
          id: string
          metadata: Json | null
          position: number | null
          search_id: string | null
          session_id: string
        }
        Insert: {
          booking_id?: string | null
          created_at?: string | null
          event_type: string
          experience_id?: string | null
          id?: string
          metadata?: Json | null
          position?: number | null
          search_id?: string | null
          session_id: string
        }
        Update: {
          booking_id?: string | null
          created_at?: string | null
          event_type?: string
          experience_id?: string | null
          id?: string
          metadata?: Json | null
          position?: number | null
          search_id?: string | null
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_search_events_search_id_fkey"
            columns: ["search_id"]
            isOneToOne: false
            referencedRelation: "ai_search_queries"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_search_queries: {
        Row: {
          conversion_booking_id: string | null
          conversion_experience_id: string | null
          converted: boolean | null
          created_at: string | null
          id: string
          lang: string | null
          query: string
          recommendation_count: number | null
          recommended_ids: string[] | null
          session_id: string | null
          user_agent: string | null
        }
        Insert: {
          conversion_booking_id?: string | null
          conversion_experience_id?: string | null
          converted?: boolean | null
          created_at?: string | null
          id?: string
          lang?: string | null
          query: string
          recommendation_count?: number | null
          recommended_ids?: string[] | null
          session_id?: string | null
          user_agent?: string | null
        }
        Update: {
          conversion_booking_id?: string | null
          conversion_experience_id?: string | null
          converted?: boolean | null
          created_at?: string | null
          id?: string
          lang?: string | null
          query?: string
          recommendation_count?: number | null
          recommended_ids?: string[] | null
          session_id?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
      alerts: {
        Row: {
          created_at: string | null
          details: Json | null
          id: string
          message: string
          resolved: boolean | null
          resolved_at: string | null
          severity: string
          type: string
        }
        Insert: {
          created_at?: string | null
          details?: Json | null
          id?: string
          message: string
          resolved?: boolean | null
          resolved_at?: string | null
          severity: string
          type: string
        }
        Update: {
          created_at?: string | null
          details?: Json | null
          id?: string
          message?: string
          resolved?: boolean | null
          resolved_at?: string | null
          severity?: string
          type?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
          user_id?: string | null
        }
        Relationships: []
      }
      autoreply_question_bank: {
        Row: {
          actif: boolean
          champ_manquant: string
          created_at: string
          id: string
          ordre: number
          texte_en: string
          texte_fr: string
          texte_he: string
        }
        Insert: {
          actif?: boolean
          champ_manquant: string
          created_at?: string
          id?: string
          ordre?: number
          texte_en: string
          texte_fr: string
          texte_he: string
        }
        Update: {
          actif?: boolean
          champ_manquant?: string
          created_at?: string
          id?: string
          ordre?: number
          texte_en?: string
          texte_fr?: string
          texte_he?: string
        }
        Relationships: []
      }
      booking_extras: {
        Row: {
          booking_id: string
          created_at: string | null
          extra_id: string
          extra_name: string | null
          extra_type: string | null
          id: string
          notes: string | null
          price: number | null
          quantity: number
          status: Database["public"]["Enums"]["booking_extra_status"] | null
          unit_price: number
          updated_at: string | null
        }
        Insert: {
          booking_id: string
          created_at?: string | null
          extra_id: string
          extra_name?: string | null
          extra_type?: string | null
          id?: string
          notes?: string | null
          price?: number | null
          quantity?: number
          status?: Database["public"]["Enums"]["booking_extra_status"] | null
          unit_price: number
          updated_at?: string | null
        }
        Update: {
          booking_id?: string
          created_at?: string | null
          extra_id?: string
          extra_name?: string | null
          extra_type?: string | null
          id?: string
          notes?: string | null
          price?: number | null
          quantity?: number
          status?: Database["public"]["Enums"]["booking_extra_status"] | null
          unit_price?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_extras_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_extras_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_extras_extra_id_fkey"
            columns: ["extra_id"]
            isOneToOne: false
            referencedRelation: "extras"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings: {
        Row: {
          checkin: string
          checkout: string
          created_at: string | null
          currency: string | null
          customer_id: string | null
          experience_id: string
          experience_price_subtotal: number
          extras_subtotal: number | null
          hotel_id: string
          id: string
          notes: string | null
          package_id: string | null
          party_size: number
          payment_status: string | null
          room_price_subtotal: number | null
          selected_room_code: string | null
          selected_room_name: string | null
          selected_room_policy: string | null
          selected_room_rate: string | null
          status: Database["public"]["Enums"]["booking_status"] | null
          stripe_payment_intent_id: string | null
          total_price: number
          updated_at: string | null
        }
        Insert: {
          checkin: string
          checkout: string
          created_at?: string | null
          currency?: string | null
          customer_id?: string | null
          experience_id: string
          experience_price_subtotal: number
          extras_subtotal?: number | null
          hotel_id: string
          id?: string
          notes?: string | null
          package_id?: string | null
          party_size: number
          payment_status?: string | null
          room_price_subtotal?: number | null
          selected_room_code?: string | null
          selected_room_name?: string | null
          selected_room_policy?: string | null
          selected_room_rate?: string | null
          status?: Database["public"]["Enums"]["booking_status"] | null
          stripe_payment_intent_id?: string | null
          total_price: number
          updated_at?: string | null
        }
        Update: {
          checkin?: string
          checkout?: string
          created_at?: string | null
          currency?: string | null
          customer_id?: string | null
          experience_id?: string
          experience_price_subtotal?: number
          extras_subtotal?: number | null
          hotel_id?: string
          id?: string
          notes?: string | null
          package_id?: string | null
          party_size?: number
          payment_status?: string | null
          room_price_subtotal?: number | null
          selected_room_code?: string | null
          selected_room_name?: string | null
          selected_room_policy?: string | null
          selected_room_rate?: string | null
          status?: Database["public"]["Enums"]["booking_status"] | null
          stripe_payment_intent_id?: string | null
          total_price?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "packages"
            referencedColumns: ["id"]
          },
        ]
      }
      bookings_hg: {
        Row: {
          board_type: string | null
          cancelled_at: string | null
          channel: string | null
          channel_detail: string | null
          checkin: string
          checkout: string
          commission_amount: number
          confirmation_token: string | null
          created_at: string
          currency: string
          customer_email: string | null
          customer_name: string | null
          experience_id: string | null
          hg_booking_id: string
          hg_raw_data: Json | null
          hg_status: string | null
          hotel_id: string | null
          id: string
          idempotency_key: string | null
          internal_notes: string | null
          is_cancelled: boolean
          lead_id: string | null
          net_price: number
          nights: number
          paid_amount: number | null
          paid_at: string | null
          party_size: number
          payment_method: string | null
          payment_status: string | null
          preferred_lang: string | null
          rate_plan: string | null
          refund_amount: number
          refunded_at: string | null
          revolut_order_id: string | null
          revolut_payment_id: string | null
          revolut_refund_id: string | null
          room_code: string | null
          room_name: string | null
          sell_price: number
          source: string
          status: string
          synced_at: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          board_type?: string | null
          cancelled_at?: string | null
          channel?: string | null
          channel_detail?: string | null
          checkin: string
          checkout: string
          commission_amount?: number
          confirmation_token?: string | null
          created_at?: string
          currency?: string
          customer_email?: string | null
          customer_name?: string | null
          experience_id?: string | null
          hg_booking_id: string
          hg_raw_data?: Json | null
          hg_status?: string | null
          hotel_id?: string | null
          id?: string
          idempotency_key?: string | null
          internal_notes?: string | null
          is_cancelled?: boolean
          lead_id?: string | null
          net_price?: number
          nights?: number
          paid_amount?: number | null
          paid_at?: string | null
          party_size?: number
          payment_method?: string | null
          payment_status?: string | null
          preferred_lang?: string | null
          rate_plan?: string | null
          refund_amount?: number
          refunded_at?: string | null
          revolut_order_id?: string | null
          revolut_payment_id?: string | null
          revolut_refund_id?: string | null
          room_code?: string | null
          room_name?: string | null
          sell_price?: number
          source?: string
          status?: string
          synced_at?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          board_type?: string | null
          cancelled_at?: string | null
          channel?: string | null
          channel_detail?: string | null
          checkin?: string
          checkout?: string
          commission_amount?: number
          confirmation_token?: string | null
          created_at?: string
          currency?: string
          customer_email?: string | null
          customer_name?: string | null
          experience_id?: string | null
          hg_booking_id?: string
          hg_raw_data?: Json | null
          hg_status?: string | null
          hotel_id?: string | null
          id?: string
          idempotency_key?: string | null
          internal_notes?: string | null
          is_cancelled?: boolean
          lead_id?: string | null
          net_price?: number
          nights?: number
          paid_amount?: number | null
          paid_at?: string | null
          party_size?: number
          payment_method?: string | null
          payment_status?: string | null
          preferred_lang?: string | null
          rate_plan?: string | null
          refund_amount?: number
          refunded_at?: string | null
          revolut_order_id?: string | null
          revolut_payment_id?: string | null
          revolut_refund_id?: string | null
          room_code?: string | null
          room_name?: string | null
          sell_price?: number
          source?: string
          status?: string
          synced_at?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_hg_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_hg_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_hg_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogue_item_teasers: {
        Row: {
          catalogue_item_id: string
          description_sensorielle: string | null
          description_sensorielle_en: string | null
          description_sensorielle_he: string | null
          nom_code: string
          nom_code_en: string | null
          nom_code_he: string | null
          secteur_latitude: number | null
          secteur_libelle: string | null
          secteur_longitude: number | null
          secteur_rayon_km: number
          statut: string
          updated_at: string
          updated_by: string | null
          visuel_url: string | null
        }
        Insert: {
          catalogue_item_id: string
          description_sensorielle?: string | null
          description_sensorielle_en?: string | null
          description_sensorielle_he?: string | null
          nom_code: string
          nom_code_en?: string | null
          nom_code_he?: string | null
          secteur_latitude?: number | null
          secteur_libelle?: string | null
          secteur_longitude?: number | null
          secteur_rayon_km?: number
          statut?: string
          updated_at?: string
          updated_by?: string | null
          visuel_url?: string | null
        }
        Update: {
          catalogue_item_id?: string
          description_sensorielle?: string | null
          description_sensorielle_en?: string | null
          description_sensorielle_he?: string | null
          nom_code?: string
          nom_code_en?: string | null
          nom_code_he?: string | null
          secteur_latitude?: number | null
          secteur_libelle?: string | null
          secteur_longitude?: number | null
          secteur_rayon_km?: number
          statut?: string
          updated_at?: string
          updated_by?: string | null
          visuel_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catalogue_item_teasers_catalogue_item_id_fkey"
            columns: ["catalogue_item_id"]
            isOneToOne: true
            referencedRelation: "catalogue_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogue_item_teasers_catalogue_item_id_fkey"
            columns: ["catalogue_item_id"]
            isOneToOne: true
            referencedRelation: "catalogue_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogue_items: {
        Row: {
          address: string | null
          city: string | null
          commercial_status: string
          commission_pourcentage: number | null
          contact_email: string | null
          contact_instagram: string | null
          contact_name: string | null
          contact_phone: string | null
          contact_website: string | null
          content_sent: boolean
          content_sent_at: string | null
          created_at: string
          created_by: string | null
          experience_id: string | null
          google_maps_link: string | null
          hotel_id: string | null
          id: string
          last_contact_date: string | null
          latitude: number | null
          legacy_proposition_id: string | null
          lien_reservation: string | null
          longitude: number | null
          mode_reservation: string | null
          name: string
          nature: string
          next_followup_date: string | null
          notes: string | null
          photo_url: string | null
          place_type: string
          prix_achat: number | null
          prix_client: number | null
          region: string | null
          source: string
          standalone_experience_id: string | null
          staymakom_category_ids: string[]
          tags: string[]
          updated_at: string
          video_done: boolean
          video_url: string | null
          visited: boolean
          visited_at: string | null
        }
        Insert: {
          address?: string | null
          city?: string | null
          commercial_status?: string
          commission_pourcentage?: number | null
          contact_email?: string | null
          contact_instagram?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_website?: string | null
          content_sent?: boolean
          content_sent_at?: string | null
          created_at?: string
          created_by?: string | null
          experience_id?: string | null
          google_maps_link?: string | null
          hotel_id?: string | null
          id?: string
          last_contact_date?: string | null
          latitude?: number | null
          legacy_proposition_id?: string | null
          lien_reservation?: string | null
          longitude?: number | null
          mode_reservation?: string | null
          name: string
          nature?: string
          next_followup_date?: string | null
          notes?: string | null
          photo_url?: string | null
          place_type?: string
          prix_achat?: number | null
          prix_client?: number | null
          region?: string | null
          source?: string
          standalone_experience_id?: string | null
          staymakom_category_ids?: string[]
          tags?: string[]
          updated_at?: string
          video_done?: boolean
          video_url?: string | null
          visited?: boolean
          visited_at?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          commercial_status?: string
          commission_pourcentage?: number | null
          contact_email?: string | null
          contact_instagram?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          contact_website?: string | null
          content_sent?: boolean
          content_sent_at?: string | null
          created_at?: string
          created_by?: string | null
          experience_id?: string | null
          google_maps_link?: string | null
          hotel_id?: string | null
          id?: string
          last_contact_date?: string | null
          latitude?: number | null
          legacy_proposition_id?: string | null
          lien_reservation?: string | null
          longitude?: number | null
          mode_reservation?: string | null
          name?: string
          nature?: string
          next_followup_date?: string | null
          notes?: string | null
          photo_url?: string | null
          place_type?: string
          prix_achat?: number | null
          prix_client?: number | null
          region?: string | null
          source?: string
          standalone_experience_id?: string | null
          staymakom_category_ids?: string[]
          tags?: string[]
          updated_at?: string
          video_done?: boolean
          video_url?: string | null
          visited?: boolean
          visited_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catalogue_items_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogue_items_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogue_items_standalone_experience_id_fkey"
            columns: ["standalone_experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogue_links: {
        Row: {
          author: string | null
          caption: string | null
          created_at: string
          id: string
          item_id: string
          platform: string
          thumbnail_url: string | null
          url: string
          url_key: string | null
        }
        Insert: {
          author?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          item_id: string
          platform?: string
          thumbnail_url?: string | null
          url: string
          url_key?: string | null
        }
        Update: {
          author?: string | null
          caption?: string | null
          created_at?: string
          id?: string
          item_id?: string
          platform?: string
          thumbnail_url?: string | null
          url?: string
          url_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catalogue_links_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "catalogue_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogue_links_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "catalogue_overview"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          bullets: string[] | null
          bullets_he: string[] | null
          created_at: string
          display_order: number | null
          editorial_tiles: Json | null
          hero_image: string | null
          icon: string | null
          icon_image: string | null
          id: string
          intro_rich_text: string | null
          intro_rich_text_fr: string | null
          intro_rich_text_he: string | null
          launch_description: string | null
          launch_description_fr: string | null
          launch_description_he: string | null
          meta_description_en: string | null
          meta_description_fr: string | null
          meta_description_he: string | null
          name: string
          name_fr: string | null
          name_he: string | null
          og_description_en: string | null
          og_description_fr: string | null
          og_description_he: string | null
          og_image: string | null
          og_title_en: string | null
          og_title_fr: string | null
          og_title_he: string | null
          presentation_title: string | null
          presentation_title_fr: string | null
          presentation_title_he: string | null
          seo_title_en: string | null
          seo_title_fr: string | null
          seo_title_he: string | null
          show_on_home: boolean
          show_on_launch: boolean
          slug: string
          status: Database["public"]["Enums"]["hotel_status"]
          updated_at: string
        }
        Insert: {
          bullets?: string[] | null
          bullets_he?: string[] | null
          created_at?: string
          display_order?: number | null
          editorial_tiles?: Json | null
          hero_image?: string | null
          icon?: string | null
          icon_image?: string | null
          id?: string
          intro_rich_text?: string | null
          intro_rich_text_fr?: string | null
          intro_rich_text_he?: string | null
          launch_description?: string | null
          launch_description_fr?: string | null
          launch_description_he?: string | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          name: string
          name_fr?: string | null
          name_he?: string | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          presentation_title?: string | null
          presentation_title_fr?: string | null
          presentation_title_he?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          show_on_home?: boolean
          show_on_launch?: boolean
          slug: string
          status?: Database["public"]["Enums"]["hotel_status"]
          updated_at?: string
        }
        Update: {
          bullets?: string[] | null
          bullets_he?: string[] | null
          created_at?: string
          display_order?: number | null
          editorial_tiles?: Json | null
          hero_image?: string | null
          icon?: string | null
          icon_image?: string | null
          id?: string
          intro_rich_text?: string | null
          intro_rich_text_fr?: string | null
          intro_rich_text_he?: string | null
          launch_description?: string | null
          launch_description_fr?: string | null
          launch_description_he?: string | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          name?: string
          name_fr?: string | null
          name_he?: string | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          presentation_title?: string | null
          presentation_title_fr?: string | null
          presentation_title_he?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          show_on_home?: boolean
          show_on_launch?: boolean
          slug?: string
          status?: Database["public"]["Enums"]["hotel_status"]
          updated_at?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          address_country: string | null
          birthdate: string | null
          city: string | null
          created_at: string
          default_party_size: number
          first_name: string
          id: string
          last_name: string
          notes: string | null
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address_country?: string | null
          birthdate?: string | null
          city?: string | null
          created_at?: string
          default_party_size?: number
          first_name: string
          id?: string
          last_name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_country?: string | null
          birthdate?: string | null
          city?: string | null
          created_at?: string
          default_party_size?: number
          first_name?: string
          id?: string
          last_name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      diagnostic_runs: {
        Row: {
          created_at: string
          duration_ms: number | null
          failed_tests: number
          id: string
          passed_tests: number
          results: Json
          total_tests: number
          user_id: string
          warning_tests: number
        }
        Insert: {
          created_at?: string
          duration_ms?: number | null
          failed_tests: number
          id?: string
          passed_tests: number
          results: Json
          total_tests: number
          user_id: string
          warning_tests: number
        }
        Update: {
          created_at?: string
          duration_ms?: number | null
          failed_tests?: number
          id?: string
          passed_tests?: number
          results?: Json
          total_tests?: number
          user_id?: string
          warning_tests?: number
        }
        Relationships: []
      }
      dossier_propositions: {
        Row: {
          catalogue_item_id: string | null
          created_at: string
          dossier_id: string
          id: string
          ordre: number
          proposition_id: string
        }
        Insert: {
          catalogue_item_id?: string | null
          created_at?: string
          dossier_id: string
          id?: string
          ordre?: number
          proposition_id: string
        }
        Update: {
          catalogue_item_id?: string | null
          created_at?: string
          dossier_id?: string
          id?: string
          ordre?: number
          proposition_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dossier_propositions_catalogue_item_id_fkey"
            columns: ["catalogue_item_id"]
            isOneToOne: false
            referencedRelation: "catalogue_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossier_propositions_catalogue_item_id_fkey"
            columns: ["catalogue_item_id"]
            isOneToOne: false
            referencedRelation: "catalogue_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossier_propositions_dossier_id_fkey"
            columns: ["dossier_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossier_propositions_proposition_id_fkey"
            columns: ["proposition_id"]
            isOneToOne: false
            referencedRelation: "propositions"
            referencedColumns: ["id"]
          },
        ]
      }
      dossiers: {
        Row: {
          afficher_prix: boolean
          created_at: string
          id: string
          message_intro: string | null
          message_intro_en: string | null
          message_intro_he: string | null
          nom_client: string
          noms_participants: string[] | null
          ordre_categories: string[] | null
          premiere_ouverture_at: string | null
          statut: string
          statut_lecture: string
          token_public: string
          trier_par_categorie: boolean
          updated_at: string
        }
        Insert: {
          afficher_prix?: boolean
          created_at?: string
          id?: string
          message_intro?: string | null
          message_intro_en?: string | null
          message_intro_he?: string | null
          nom_client: string
          noms_participants?: string[] | null
          ordre_categories?: string[] | null
          premiere_ouverture_at?: string | null
          statut?: string
          statut_lecture?: string
          token_public?: string
          trier_par_categorie?: boolean
          updated_at?: string
        }
        Update: {
          afficher_prix?: boolean
          created_at?: string
          id?: string
          message_intro?: string | null
          message_intro_en?: string | null
          message_intro_he?: string | null
          nom_client?: string
          noms_participants?: string[] | null
          ordre_categories?: string[] | null
          premiere_ouverture_at?: string | null
          statut?: string
          statut_lecture?: string
          token_public?: string
          trier_par_categorie?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      dossiers_voyage: {
        Row: {
          afficher_prix: boolean
          archive: boolean
          autoreply_envoye_at: string | null
          budget_fourchette: string | null
          demande_formulaire: Json | null
          autoreply_envoyer_apres: string | null
          brief_data: Json
          brief_valide_par_shana: boolean
          budget_estime: number | null
          canal_origine: string
          contenu_brut_recu: string | null
          created_at: string
          created_by: string | null
          dates_arrivee: string | null
          dates_depart: string | null
          derniere_ouverture_at: string | null
          destinataire_type: string
          devise: string | null
          email: string | null
          envoye_at: string | null
          est_modele: boolean
          id: string
          langue: string | null
          lead_id: string | null
          lieux_imposes: Json
          message_intro: string | null
          message_intro_en: string | null
          message_intro_he: string | null
          modele_source_id: string | null
          nb_ouvertures: number
          nb_voyageurs: number | null
          nom_destinataire: string
          noms_participants: string[] | null
          objectif: string
          ordre_categories: string[] | null
          paye_at: string | null
          point_depart: string
          premiere_ouverture_at: string | null
          reference: string | null
          regions: string[] | null
          retours_recus_at: string | null
          statut: string
          statut_lecture: string | null
          telephone: string | null
          token_public: string
          trier_par_categorie: boolean
          updated_at: string
          version_active_id: string | null
          version_verrouillee_id: string | null
        }
        Insert: {
          afficher_prix?: boolean
          archive?: boolean
          autoreply_envoye_at?: string | null
          budget_fourchette?: string | null
          demande_formulaire?: Json | null
          autoreply_envoyer_apres?: string | null
          brief_data?: Json
          brief_valide_par_shana?: boolean
          budget_estime?: number | null
          canal_origine?: string
          contenu_brut_recu?: string | null
          created_at?: string
          created_by?: string | null
          dates_arrivee?: string | null
          dates_depart?: string | null
          derniere_ouverture_at?: string | null
          destinataire_type?: string
          devise?: string | null
          email?: string | null
          envoye_at?: string | null
          est_modele?: boolean
          id?: string
          langue?: string | null
          lead_id?: string | null
          lieux_imposes?: Json
          message_intro?: string | null
          message_intro_en?: string | null
          message_intro_he?: string | null
          modele_source_id?: string | null
          nb_ouvertures?: number
          nb_voyageurs?: number | null
          nom_destinataire: string
          noms_participants?: string[] | null
          objectif?: string
          ordre_categories?: string[] | null
          paye_at?: string | null
          point_depart?: string
          premiere_ouverture_at?: string | null
          reference?: string | null
          regions?: string[] | null
          retours_recus_at?: string | null
          statut?: string
          statut_lecture?: string | null
          telephone?: string | null
          token_public?: string
          trier_par_categorie?: boolean
          updated_at?: string
          version_active_id?: string | null
          version_verrouillee_id?: string | null
        }
        Update: {
          afficher_prix?: boolean
          archive?: boolean
          autoreply_envoye_at?: string | null
          budget_fourchette?: string | null
          demande_formulaire?: Json | null
          autoreply_envoyer_apres?: string | null
          brief_data?: Json
          brief_valide_par_shana?: boolean
          budget_estime?: number | null
          canal_origine?: string
          contenu_brut_recu?: string | null
          created_at?: string
          created_by?: string | null
          dates_arrivee?: string | null
          dates_depart?: string | null
          derniere_ouverture_at?: string | null
          destinataire_type?: string
          devise?: string | null
          email?: string | null
          envoye_at?: string | null
          est_modele?: boolean
          id?: string
          langue?: string | null
          lead_id?: string | null
          lieux_imposes?: Json
          message_intro?: string | null
          message_intro_en?: string | null
          message_intro_he?: string | null
          modele_source_id?: string | null
          nb_ouvertures?: number
          nb_voyageurs?: number | null
          nom_destinataire?: string
          noms_participants?: string[] | null
          objectif?: string
          ordre_categories?: string[] | null
          paye_at?: string | null
          point_depart?: string
          premiere_ouverture_at?: string | null
          reference?: string | null
          regions?: string[] | null
          retours_recus_at?: string | null
          statut?: string
          statut_lecture?: string | null
          telephone?: string | null
          token_public?: string
          trier_par_categorie?: boolean
          updated_at?: string
          version_active_id?: string | null
          version_verrouillee_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dossiers_voyage_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_modele_source_id_fkey"
            columns: ["modele_source_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_version_active_fkey"
            columns: ["version_active_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_version_verrouillee_fkey"
            columns: ["version_verrouillee_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      dossiers_voyage_lignes: {
        Row: {
          alerte_a_contacter: boolean
          casher: boolean | null
          catalogue_item_id: string | null
          consigne_regeneration: string | null
          cout_achat_estime: number | null
          created_at: string
          experience_id: string | null
          fiche_jamais_formalisee: boolean
          hotel_id: string | null
          id: string
          jour: number
          nature: string
          ordre: number
          origine: string
          prix_vente_estime: number | null
          standalone_experience_id: string | null
          texte_libre: string | null
          updated_at: string
          verrouillee_regeneration: boolean
          version_id: string
        }
        Insert: {
          alerte_a_contacter?: boolean
          casher?: boolean | null
          catalogue_item_id?: string | null
          consigne_regeneration?: string | null
          cout_achat_estime?: number | null
          created_at?: string
          experience_id?: string | null
          fiche_jamais_formalisee?: boolean
          hotel_id?: string | null
          id?: string
          jour: number
          nature: string
          ordre?: number
          origine?: string
          prix_vente_estime?: number | null
          standalone_experience_id?: string | null
          texte_libre?: string | null
          updated_at?: string
          verrouillee_regeneration?: boolean
          version_id: string
        }
        Update: {
          alerte_a_contacter?: boolean
          casher?: boolean | null
          catalogue_item_id?: string | null
          consigne_regeneration?: string | null
          cout_achat_estime?: number | null
          created_at?: string
          experience_id?: string | null
          fiche_jamais_formalisee?: boolean
          hotel_id?: string | null
          id?: string
          jour?: number
          nature?: string
          ordre?: number
          origine?: string
          prix_vente_estime?: number | null
          standalone_experience_id?: string | null
          texte_libre?: string | null
          updated_at?: string
          verrouillee_regeneration?: boolean
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dossiers_voyage_lignes_catalogue_item_id_fkey"
            columns: ["catalogue_item_id"]
            isOneToOne: false
            referencedRelation: "catalogue_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_lignes_catalogue_item_id_fkey"
            columns: ["catalogue_item_id"]
            isOneToOne: false
            referencedRelation: "catalogue_overview"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_lignes_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_lignes_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_lignes_standalone_experience_id_fkey"
            columns: ["standalone_experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_lignes_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      dossiers_voyage_retours: {
        Row: {
          commentaire: string | null
          created_at: string
          id: string
          ligne_id: string | null
          reaction: string | null
          version_id: string
        }
        Insert: {
          commentaire?: string | null
          created_at?: string
          id?: string
          ligne_id?: string | null
          reaction?: string | null
          version_id: string
        }
        Update: {
          commentaire?: string | null
          created_at?: string
          id?: string
          ligne_id?: string | null
          reaction?: string | null
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dossiers_voyage_retours_ligne_id_fkey"
            columns: ["ligne_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage_lignes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_retours_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      dossiers_voyage_versions: {
        Row: {
          created_at: string
          cree_depuis_version_id: string | null
          cree_par: string | null
          dossier_id: string
          id: string
          label: string | null
          note_interne: string | null
          numero: number
          prix_total_achat: number | null
          prix_total_vente: number | null
          statut: string
        }
        Insert: {
          created_at?: string
          cree_depuis_version_id?: string | null
          cree_par?: string | null
          dossier_id: string
          id?: string
          label?: string | null
          note_interne?: string | null
          numero: number
          prix_total_achat?: number | null
          prix_total_vente?: number | null
          statut?: string
        }
        Update: {
          created_at?: string
          cree_depuis_version_id?: string | null
          cree_par?: string | null
          dossier_id?: string
          id?: string
          label?: string | null
          note_interne?: string | null
          numero?: number
          prix_total_achat?: number | null
          prix_total_vente?: number | null
          statut?: string
        }
        Relationships: [
          {
            foreignKeyName: "dossiers_voyage_versions_cree_depuis_version_id_fkey"
            columns: ["cree_depuis_version_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage_versions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dossiers_voyage_versions_dossier_id_fkey"
            columns: ["dossier_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage"
            referencedColumns: ["id"]
          },
        ]
      }
      error_events: {
        Row: {
          created_at: string
          fingerprint: string
          id: string
          message: string
          page_url: string | null
          stack: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          fingerprint: string
          id?: string
          message: string
          page_url?: string | null
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          fingerprint?: string
          id?: string
          message?: string
          page_url?: string | null
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      error_groups: {
        Row: {
          fingerprint: string
          first_seen_at: string
          id: string
          last_seen_at: string
          message: string
          occurrences: number
          page_url: string | null
          stack: string | null
          status: string
          status_updated_at: string | null
          status_updated_by: string | null
        }
        Insert: {
          fingerprint: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          message: string
          occurrences?: number
          page_url?: string | null
          stack?: string | null
          status?: string
          status_updated_at?: string | null
          status_updated_by?: string | null
        }
        Update: {
          fingerprint?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          message?: string
          occurrences?: number
          page_url?: string | null
          stack?: string | null
          status?: string
          status_updated_at?: string | null
          status_updated_by?: string | null
        }
        Relationships: []
      }
      experience_extras: {
        Row: {
          created_at: string | null
          experience_id: string
          extra_id: string
          id: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          experience_id: string
          extra_id: string
          id?: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          experience_id?: string
          extra_id?: string
          id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "experience_extras_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experience_extras_extra_id_fkey"
            columns: ["extra_id"]
            isOneToOne: false
            referencedRelation: "extras"
            referencedColumns: ["id"]
          },
        ]
      }
      experience_highlight_tags: {
        Row: {
          created_at: string
          experience_id: string
          id: string
          tag_id: string
        }
        Insert: {
          created_at?: string
          experience_id: string
          id?: string
          tag_id: string
        }
        Update: {
          created_at?: string
          experience_id?: string
          id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience_highlight_tags_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experience_highlight_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "highlight_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      experience_includes: {
        Row: {
          created_at: string
          description: string | null
          description_he: string | null
          experience_id: string
          icon_url: string | null
          id: string
          order_index: number
          published: boolean
          title: string
          title_he: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          description_he?: string | null
          experience_id: string
          icon_url?: string | null
          id?: string
          order_index?: number
          published?: boolean
          title: string
          title_he?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          description_he?: string | null
          experience_id?: string
          icon_url?: string | null
          id?: string
          order_index?: number
          published?: boolean
          title?: string
          title_he?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience_includes_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      experience_reviews: {
        Row: {
          created_at: string
          customer_id: string | null
          experience_id: string
          id: string
          published: boolean
          rating: number
          text: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_id?: string | null
          experience_id: string
          id?: string
          published?: boolean
          rating: number
          text: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string | null
          experience_id?: string
          id?: string
          published?: boolean
          rating?: number
          text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience_reviews_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_addons: {
        Row: {
          calculation_order: number | null
          created_at: string | null
          description: string | null
          description_he: string | null
          experience_id: string
          id: string
          is_active: boolean | null
          is_percentage: boolean | null
          name: string
          name_he: string | null
          type: Database["public"]["Enums"]["addon_type"]
          updated_at: string | null
          value: number
        }
        Insert: {
          calculation_order?: number | null
          created_at?: string | null
          description?: string | null
          description_he?: string | null
          experience_id: string
          id?: string
          is_active?: boolean | null
          is_percentage?: boolean | null
          name: string
          name_he?: string | null
          type: Database["public"]["Enums"]["addon_type"]
          updated_at?: string | null
          value: number
        }
        Update: {
          calculation_order?: number | null
          created_at?: string | null
          description?: string | null
          description_he?: string | null
          experience_id?: string
          id?: string
          is_active?: boolean | null
          is_percentage?: boolean | null
          name?: string
          name_he?: string | null
          type?: Database["public"]["Enums"]["addon_type"]
          updated_at?: string | null
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "experience2_addons_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_availability_rules: {
        Row: {
          created_at: string
          date_from: string | null
          date_to: string | null
          days_of_week: number[] | null
          experience_id: string
          id: string
          is_active: boolean
          label: string | null
          label_he: string | null
          origin: string
          rule_type: string
          specific_dates: string[] | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          date_from?: string | null
          date_to?: string | null
          days_of_week?: number[] | null
          experience_id: string
          id?: string
          is_active?: boolean
          label?: string | null
          label_he?: string | null
          origin?: string
          rule_type: string
          specific_dates?: string[] | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          date_from?: string | null
          date_to?: string | null
          days_of_week?: number[] | null
          experience_id?: string
          id?: string
          is_active?: boolean
          label?: string | null
          label_he?: string | null
          origin?: string
          rule_type?: string
          specific_dates?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience2_availability_rules_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_date_options: {
        Row: {
          checkin: string
          checkout: string
          created_at: string
          discount_percent: number | null
          experience_id: string
          featured: boolean
          id: string
          is_active: boolean
          label: string | null
          label_he: string | null
          order_index: number
          original_price: number | null
          price_override: number | null
          updated_at: string
        }
        Insert: {
          checkin: string
          checkout: string
          created_at?: string
          discount_percent?: number | null
          experience_id: string
          featured?: boolean
          id?: string
          is_active?: boolean
          label?: string | null
          label_he?: string | null
          order_index?: number
          original_price?: number | null
          price_override?: number | null
          updated_at?: string
        }
        Update: {
          checkin?: string
          checkout?: string
          created_at?: string
          discount_percent?: number | null
          experience_id?: string
          featured?: boolean
          id?: string
          is_active?: boolean
          label?: string | null
          label_he?: string | null
          order_index?: number
          original_price?: number | null
          price_override?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience2_date_options_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_extras: {
        Row: {
          created_at: string | null
          experience_id: string
          extra_id: string
          id: string
          position: number
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          experience_id: string
          extra_id: string
          id?: string
          position?: number
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          experience_id?: string
          extra_id?: string
          id?: string
          position?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "experience2_extras_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experience2_extras_extra_id_fkey"
            columns: ["extra_id"]
            isOneToOne: false
            referencedRelation: "hotel2_extras"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_highlight_tags: {
        Row: {
          created_at: string
          experience_id: string
          id: string
          position: number
          tag_id: string
        }
        Insert: {
          created_at?: string
          experience_id: string
          id?: string
          position?: number
          tag_id: string
        }
        Update: {
          created_at?: string
          experience_id?: string
          id?: string
          position?: number
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience2_highlight_tags_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experience2_highlight_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "highlight_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_hotels: {
        Row: {
          created_at: string | null
          experience_id: string
          hotel_id: string
          id: string
          nights: number | null
          notes: string | null
          notes_he: string | null
          position: number
        }
        Insert: {
          created_at?: string | null
          experience_id: string
          hotel_id: string
          id?: string
          nights?: number | null
          notes?: string | null
          notes_he?: string | null
          position?: number
        }
        Update: {
          created_at?: string | null
          experience_id?: string
          hotel_id?: string
          id?: string
          nights?: number | null
          notes?: string | null
          notes_he?: string | null
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "experience2_hotels_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experience2_hotels_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_includes: {
        Row: {
          created_at: string
          description: string | null
          description_he: string | null
          experience_id: string
          icon_url: string | null
          id: string
          order_index: number
          published: boolean
          title: string
          title_he: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          description_he?: string | null
          experience_id: string
          icon_url?: string | null
          id?: string
          order_index?: number
          published?: boolean
          title: string
          title_he?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          description_he?: string | null
          experience_id?: string
          icon_url?: string | null
          id?: string
          order_index?: number
          published?: boolean
          title?: string
          title_he?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience2_includes_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_practical_info: {
        Row: {
          created_at: string
          experience_id: string
          field_key: string | null
          icon: string | null
          id: string
          is_visible: boolean
          label: string
          label_he: string | null
          order_index: number
          source: string
          updated_at: string
          value: string
          value_he: string | null
        }
        Insert: {
          created_at?: string
          experience_id: string
          field_key?: string | null
          icon?: string | null
          id?: string
          is_visible?: boolean
          label: string
          label_he?: string | null
          order_index?: number
          source?: string
          updated_at?: string
          value: string
          value_he?: string | null
        }
        Update: {
          created_at?: string
          experience_id?: string
          field_key?: string | null
          icon?: string | null
          id?: string
          is_visible?: boolean
          label?: string
          label_he?: string | null
          order_index?: number
          source?: string
          updated_at?: string
          value?: string
          value_he?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "experience2_practical_info_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
        ]
      }
      experience2_reviews: {
        Row: {
          comment: string | null
          comment_en: string | null
          comment_he: string | null
          created_at: string | null
          experience_id: string
          id: string
          is_visible: boolean | null
          rating: number
          user_name: string
        }
        Insert: {
          comment?: string | null
          comment_en?: string | null
          comment_he?: string | null
          created_at?: string | null
          experience_id: string
          id?: string
          is_visible?: boolean | null
          rating: number
          user_name: string
        }
        Update: {
          comment?: string | null
          comment_en?: string | null
          comment_he?: string | null
          created_at?: string | null
          experience_id?: string
          id?: string
          is_visible?: boolean | null
          rating?: number
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience2_reviews_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
        ]
      }
      experiences: {
        Row: {
          accessibility_info: string | null
          accessibility_info_fr: string | null
          accessibility_info_he: string | null
          address: string | null
          address_fr: string | null
          address_he: string | null
          adult_only: boolean | null
          base_price: number
          base_price_type: Database["public"]["Enums"]["base_price_type"] | null
          cancellation_policy: string | null
          cancellation_policy_fr: string | null
          cancellation_policy_he: string | null
          category_id: string | null
          checkin_time: string | null
          checkout_time: string | null
          created_at: string | null
          currency: string | null
          duration: string | null
          duration_fr: string | null
          duration_he: string | null
          good_to_know: string[] | null
          good_to_know_fr: string[] | null
          good_to_know_he: string[] | null
          google_maps_link: string | null
          hero_image: string | null
          hotel_id: string
          id: string
          includes: string[] | null
          includes_fr: string[] | null
          includes_he: string[] | null
          lead_time_days: number | null
          long_copy: string | null
          long_copy_fr: string | null
          long_copy_he: string | null
          max_nights: number | null
          max_party: number | null
          meta_description_en: string | null
          meta_description_fr: string | null
          meta_description_he: string | null
          min_nights: number | null
          min_party: number | null
          not_includes: string[] | null
          not_includes_fr: string[] | null
          not_includes_he: string[] | null
          og_description_en: string | null
          og_description_fr: string | null
          og_description_he: string | null
          og_image: string | null
          og_title_en: string | null
          og_title_fr: string | null
          og_title_he: string | null
          photos: string[] | null
          region_type: string | null
          seo_title_en: string | null
          seo_title_fr: string | null
          seo_title_he: string | null
          services: string[] | null
          services_fr: string[] | null
          services_he: string[] | null
          slug: string
          status: Database["public"]["Enums"]["hotel_status"] | null
          subtitle: string | null
          subtitle_fr: string | null
          subtitle_he: string | null
          title: string
          title_fr: string | null
          title_he: string | null
          updated_at: string | null
        }
        Insert: {
          accessibility_info?: string | null
          accessibility_info_fr?: string | null
          accessibility_info_he?: string | null
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          adult_only?: boolean | null
          base_price: number
          base_price_type?:
            | Database["public"]["Enums"]["base_price_type"]
            | null
          cancellation_policy?: string | null
          cancellation_policy_fr?: string | null
          cancellation_policy_he?: string | null
          category_id?: string | null
          checkin_time?: string | null
          checkout_time?: string | null
          created_at?: string | null
          currency?: string | null
          duration?: string | null
          duration_fr?: string | null
          duration_he?: string | null
          good_to_know?: string[] | null
          good_to_know_fr?: string[] | null
          good_to_know_he?: string[] | null
          google_maps_link?: string | null
          hero_image?: string | null
          hotel_id: string
          id?: string
          includes?: string[] | null
          includes_fr?: string[] | null
          includes_he?: string[] | null
          lead_time_days?: number | null
          long_copy?: string | null
          long_copy_fr?: string | null
          long_copy_he?: string | null
          max_nights?: number | null
          max_party?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          min_nights?: number | null
          min_party?: number | null
          not_includes?: string[] | null
          not_includes_fr?: string[] | null
          not_includes_he?: string[] | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          photos?: string[] | null
          region_type?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          services?: string[] | null
          services_fr?: string[] | null
          services_he?: string[] | null
          slug: string
          status?: Database["public"]["Enums"]["hotel_status"] | null
          subtitle?: string | null
          subtitle_fr?: string | null
          subtitle_he?: string | null
          title: string
          title_fr?: string | null
          title_he?: string | null
          updated_at?: string | null
        }
        Update: {
          accessibility_info?: string | null
          accessibility_info_fr?: string | null
          accessibility_info_he?: string | null
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          adult_only?: boolean | null
          base_price?: number
          base_price_type?:
            | Database["public"]["Enums"]["base_price_type"]
            | null
          cancellation_policy?: string | null
          cancellation_policy_fr?: string | null
          cancellation_policy_he?: string | null
          category_id?: string | null
          checkin_time?: string | null
          checkout_time?: string | null
          created_at?: string | null
          currency?: string | null
          duration?: string | null
          duration_fr?: string | null
          duration_he?: string | null
          good_to_know?: string[] | null
          good_to_know_fr?: string[] | null
          good_to_know_he?: string[] | null
          google_maps_link?: string | null
          hero_image?: string | null
          hotel_id?: string
          id?: string
          includes?: string[] | null
          includes_fr?: string[] | null
          includes_he?: string[] | null
          lead_time_days?: number | null
          long_copy?: string | null
          long_copy_fr?: string | null
          long_copy_he?: string | null
          max_nights?: number | null
          max_party?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          min_nights?: number | null
          min_party?: number | null
          not_includes?: string[] | null
          not_includes_fr?: string[] | null
          not_includes_he?: string[] | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          photos?: string[] | null
          region_type?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          services?: string[] | null
          services_fr?: string[] | null
          services_he?: string[] | null
          slug?: string
          status?: Database["public"]["Enums"]["hotel_status"] | null
          subtitle?: string | null
          subtitle_fr?: string | null
          subtitle_he?: string | null
          title?: string
          title_fr?: string | null
          title_he?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "experiences_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiences_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      experiences2: {
        Row: {
          accessibility_info: string | null
          accessibility_info_fr: string | null
          accessibility_info_he: string | null
          address: string | null
          address_fr: string | null
          address_he: string | null
          adult_only: boolean | null
          bar_rate: number | null
          bar_rate_markup_is_pct: boolean | null
          bar_rate_markup_value: number | null
          base_price: number
          base_price_type: Database["public"]["Enums"]["base_price_type"] | null
          cancellation_policy: string | null
          cancellation_policy_fr: string | null
          cancellation_policy_he: string | null
          category_id: string | null
          checkin_time: string | null
          checkout_time: string | null
          commission_addons_pct: number | null
          commission_room_pct: number | null
          created_at: string | null
          currency: string | null
          display_order: number | null
          duration: string | null
          duration_fr: string | null
          duration_he: string | null
          experience_cost_fixed: number | null
          experience_cost_per_person: number | null
          experience_net_cost: number | null
          experience_sell_fixed: number | null
          experience_sell_per_person: number | null
          featured_on_home: boolean | null
          good_to_know: string[] | null
          good_to_know_fr: string[] | null
          good_to_know_he: string[] | null
          google_maps_link: string | null
          hero_image: string | null
          home_display_order: number | null
          hotel_id: string | null
          id: string
          includes: string[] | null
          includes_fr: string[] | null
          includes_he: string[] | null
          lead_time_days: number | null
          long_copy: string | null
          long_copy_fr: string | null
          long_copy_he: string | null
          max_nights: number | null
          max_party: number | null
          meta_description_en: string | null
          meta_description_fr: string | null
          meta_description_he: string | null
          min_nights: number | null
          min_party: number | null
          not_includes: string[] | null
          not_includes_fr: string[] | null
          not_includes_he: string[] | null
          og_description_en: string | null
          og_description_fr: string | null
          og_description_he: string | null
          og_image: string | null
          og_title_en: string | null
          og_title_fr: string | null
          og_title_he: string | null
          photos: string[] | null
          preferred_board_type: string | null
          offer_type: string
          breakfast_rate_found: boolean | null
          breakfast_rate_dates: number | null
          breakfast_rate_checked_at: string | null
          pricing_model: string
          promo_is_percentage: boolean | null
          promo_type: string | null
          promo_value: number | null
          region_type: string | null
          room_net_rate: number | null
          seo_title_en: string | null
          seo_title_fr: string | null
          seo_title_he: string | null
          services: string[] | null
          services_fr: string[] | null
          services_he: string[] | null
          show_on_v3_only: boolean
          slug: string
          status: Database["public"]["Enums"]["hotel_status"] | null
          subtitle: string | null
          subtitle_fr: string | null
          subtitle_he: string | null
          tax_foreign_exempt_room: boolean | null
          tax_pct: number | null
          thumbnail_image: string | null
          title: string
          title_fr: string | null
          title_he: string | null
          updated_at: string | null
        }
        Insert: {
          accessibility_info?: string | null
          accessibility_info_fr?: string | null
          accessibility_info_he?: string | null
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          adult_only?: boolean | null
          bar_rate?: number | null
          bar_rate_markup_is_pct?: boolean | null
          bar_rate_markup_value?: number | null
          base_price: number
          base_price_type?:
            | Database["public"]["Enums"]["base_price_type"]
            | null
          cancellation_policy?: string | null
          cancellation_policy_fr?: string | null
          cancellation_policy_he?: string | null
          category_id?: string | null
          checkin_time?: string | null
          checkout_time?: string | null
          commission_addons_pct?: number | null
          commission_room_pct?: number | null
          created_at?: string | null
          currency?: string | null
          display_order?: number | null
          duration?: string | null
          duration_fr?: string | null
          duration_he?: string | null
          experience_cost_fixed?: number | null
          experience_cost_per_person?: number | null
          experience_net_cost?: number | null
          experience_sell_fixed?: number | null
          experience_sell_per_person?: number | null
          featured_on_home?: boolean | null
          good_to_know?: string[] | null
          good_to_know_fr?: string[] | null
          good_to_know_he?: string[] | null
          google_maps_link?: string | null
          hero_image?: string | null
          home_display_order?: number | null
          hotel_id?: string | null
          id?: string
          includes?: string[] | null
          includes_fr?: string[] | null
          includes_he?: string[] | null
          lead_time_days?: number | null
          long_copy?: string | null
          long_copy_fr?: string | null
          long_copy_he?: string | null
          max_nights?: number | null
          max_party?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          min_nights?: number | null
          min_party?: number | null
          not_includes?: string[] | null
          not_includes_fr?: string[] | null
          not_includes_he?: string[] | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          photos?: string[] | null
          preferred_board_type?: string | null
          offer_type?: string
          breakfast_rate_found?: boolean | null
          breakfast_rate_dates?: number | null
          breakfast_rate_checked_at?: string | null
          pricing_model?: string
          promo_is_percentage?: boolean | null
          promo_type?: string | null
          promo_value?: number | null
          region_type?: string | null
          room_net_rate?: number | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          services?: string[] | null
          services_fr?: string[] | null
          services_he?: string[] | null
          show_on_v3_only?: boolean
          slug: string
          status?: Database["public"]["Enums"]["hotel_status"] | null
          subtitle?: string | null
          subtitle_fr?: string | null
          subtitle_he?: string | null
          tax_foreign_exempt_room?: boolean | null
          tax_pct?: number | null
          thumbnail_image?: string | null
          title: string
          title_fr?: string | null
          title_he?: string | null
          updated_at?: string | null
        }
        Update: {
          accessibility_info?: string | null
          accessibility_info_fr?: string | null
          accessibility_info_he?: string | null
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          adult_only?: boolean | null
          bar_rate?: number | null
          bar_rate_markup_is_pct?: boolean | null
          bar_rate_markup_value?: number | null
          base_price?: number
          base_price_type?:
            | Database["public"]["Enums"]["base_price_type"]
            | null
          cancellation_policy?: string | null
          cancellation_policy_fr?: string | null
          cancellation_policy_he?: string | null
          category_id?: string | null
          checkin_time?: string | null
          checkout_time?: string | null
          commission_addons_pct?: number | null
          commission_room_pct?: number | null
          created_at?: string | null
          currency?: string | null
          display_order?: number | null
          duration?: string | null
          duration_fr?: string | null
          duration_he?: string | null
          experience_cost_fixed?: number | null
          experience_cost_per_person?: number | null
          experience_net_cost?: number | null
          experience_sell_fixed?: number | null
          experience_sell_per_person?: number | null
          featured_on_home?: boolean | null
          good_to_know?: string[] | null
          good_to_know_fr?: string[] | null
          good_to_know_he?: string[] | null
          google_maps_link?: string | null
          hero_image?: string | null
          home_display_order?: number | null
          hotel_id?: string | null
          id?: string
          includes?: string[] | null
          includes_fr?: string[] | null
          includes_he?: string[] | null
          lead_time_days?: number | null
          long_copy?: string | null
          long_copy_fr?: string | null
          long_copy_he?: string | null
          max_nights?: number | null
          max_party?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          min_nights?: number | null
          min_party?: number | null
          not_includes?: string[] | null
          not_includes_fr?: string[] | null
          not_includes_he?: string[] | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          photos?: string[] | null
          preferred_board_type?: string | null
          offer_type?: string
          breakfast_rate_found?: boolean | null
          breakfast_rate_dates?: number | null
          breakfast_rate_checked_at?: string | null
          pricing_model?: string
          promo_is_percentage?: boolean | null
          promo_type?: string | null
          promo_value?: number | null
          region_type?: string | null
          room_net_rate?: number | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          services?: string[] | null
          services_fr?: string[] | null
          services_he?: string[] | null
          show_on_v3_only?: boolean
          slug?: string
          status?: Database["public"]["Enums"]["hotel_status"] | null
          subtitle?: string | null
          subtitle_fr?: string | null
          subtitle_he?: string | null
          tax_foreign_exempt_room?: boolean | null
          tax_pct?: number | null
          thumbnail_image?: string | null
          title?: string
          title_fr?: string | null
          title_he?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "experiences2_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experiences2_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
        ]
      }
      extras: {
        Row: {
          created_at: string | null
          currency: string | null
          description: string | null
          description_he: string | null
          hotel_id: string
          id: string
          image_url: string | null
          is_available: boolean | null
          max_qty: number | null
          name: string
          name_he: string | null
          price: number
          pricing_type: Database["public"]["Enums"]["pricing_type"] | null
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          currency?: string | null
          description?: string | null
          description_he?: string | null
          hotel_id: string
          id?: string
          image_url?: string | null
          is_available?: boolean | null
          max_qty?: number | null
          name: string
          name_he?: string | null
          price: number
          pricing_type?: Database["public"]["Enums"]["pricing_type"] | null
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          currency?: string | null
          description?: string | null
          description_he?: string | null
          hotel_id?: string
          id?: string
          image_url?: string | null
          is_available?: boolean | null
          max_qty?: number | null
          name?: string
          name_he?: string | null
          price?: number
          pricing_type?: Database["public"]["Enums"]["pricing_type"] | null
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "extras_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_cards: {
        Row: {
          amount: number | null
          amount_used: number
          booking_id: string | null
          code: string
          created_at: string
          currency: string | null
          delivery_date: string
          delivery_type: string | null
          experience_id: string | null
          expires_at: string
          id: string
          language: string | null
          message: string | null
          paid_at: string | null
          payment_status: string
          recipient_email: string
          recipient_name: string | null
          redeemed_at: string | null
          revolut_order_id: string | null
          sender_email: string
          sender_name: string
          sent_at: string | null
          status: string
          stripe_payment_intent_id: string | null
          type: string
          updated_at: string
        }
        Insert: {
          amount?: number | null
          amount_used?: number
          booking_id?: string | null
          code: string
          created_at?: string
          currency?: string | null
          delivery_date?: string
          delivery_type?: string | null
          experience_id?: string | null
          expires_at?: string
          id?: string
          language?: string | null
          message?: string | null
          paid_at?: string | null
          payment_status?: string
          recipient_email: string
          recipient_name?: string | null
          redeemed_at?: string | null
          revolut_order_id?: string | null
          sender_email: string
          sender_name: string
          sent_at?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          amount?: number | null
          amount_used?: number
          booking_id?: string | null
          code?: string
          created_at?: string
          currency?: string | null
          delivery_date?: string
          delivery_type?: string | null
          experience_id?: string | null
          expires_at?: string
          id?: string
          language?: string | null
          message?: string | null
          paid_at?: string | null
          payment_status?: string
          recipient_email?: string
          recipient_name?: string | null
          redeemed_at?: string | null
          revolut_order_id?: string | null
          sender_email?: string
          sender_name?: string
          sent_at?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_cards_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_cards_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gift_cards_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      global_settings: {
        Row: {
          contact_email: string | null
          created_at: string | null
          default_commission_rate: number | null
          default_currency: string | null
          id: string
          instagram_handle: string | null
          key: string
          meta_description_en: string | null
          meta_description_fr: string | null
          meta_description_he: string | null
          og_description_en: string | null
          og_description_fr: string | null
          og_description_he: string | null
          og_image: string | null
          og_title_en: string | null
          og_title_fr: string | null
          og_title_he: string | null
          partners_email: string | null
          reassurance_enabled: boolean
          reassurance_text_en: string | null
          reassurance_text_fr: string | null
          reassurance_text_he: string | null
          seo_title_en: string | null
          seo_title_fr: string | null
          seo_title_he: string | null
          service_fee: number | null
          site_name: string | null
          site_tagline: string | null
          stripe_publishable_key: string | null
          updated_at: string | null
        }
        Insert: {
          contact_email?: string | null
          created_at?: string | null
          default_commission_rate?: number | null
          default_currency?: string | null
          id?: string
          instagram_handle?: string | null
          key: string
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          partners_email?: string | null
          reassurance_enabled?: boolean
          reassurance_text_en?: string | null
          reassurance_text_fr?: string | null
          reassurance_text_he?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          service_fee?: number | null
          site_name?: string | null
          site_tagline?: string | null
          stripe_publishable_key?: string | null
          updated_at?: string | null
        }
        Update: {
          contact_email?: string | null
          created_at?: string | null
          default_commission_rate?: number | null
          default_currency?: string | null
          id?: string
          instagram_handle?: string | null
          key?: string
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          partners_email?: string | null
          reassurance_enabled?: boolean
          reassurance_text_en?: string | null
          reassurance_text_fr?: string | null
          reassurance_text_he?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          service_fee?: number | null
          site_name?: string | null
          site_tagline?: string | null
          stripe_publishable_key?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      health_checks: {
        Row: {
          created_at: string | null
          id: string
          results: Json
          status: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          results: Json
          status: string
        }
        Update: {
          created_at?: string | null
          id?: string
          results?: Json
          status?: string
        }
        Relationships: []
      }
      highlight_tags: {
        Row: {
          created_at: string
          display_order: number
          icon: string | null
          id: string
          is_common: boolean
          label_en: string
          label_fr: string | null
          label_he: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          icon?: string | null
          id?: string
          is_common?: boolean
          label_en: string
          label_fr?: string | null
          label_he?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          icon?: string | null
          id?: string
          is_common?: boolean
          label_en?: string
          label_fr?: string | null
          label_he?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      hotel_admins: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          hotel_id: string
          job_title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          hotel_id: string
          job_title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          hotel_id?: string
          job_title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel_admins_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel2_extras: {
        Row: {
          created_at: string | null
          currency: string
          hotel_id: string
          id: string
          image_url: string | null
          is_available: boolean | null
          name: string
          name_he: string | null
          price: number
          pricing_type: string
          sort_order: number | null
        }
        Insert: {
          created_at?: string | null
          currency?: string
          hotel_id: string
          id?: string
          image_url?: string | null
          is_available?: boolean | null
          name: string
          name_he?: string | null
          price?: number
          pricing_type?: string
          sort_order?: number | null
        }
        Update: {
          created_at?: string | null
          currency?: string
          hotel_id?: string
          id?: string
          image_url?: string | null
          is_available?: boolean | null
          name?: string
          name_he?: string | null
          price?: number
          pricing_type?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "hotel2_extras_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
        ]
      }
      hotel2_highlight_tags: {
        Row: {
          hotel_id: string
          position: number
          tag_id: string
        }
        Insert: {
          hotel_id: string
          position?: number
          tag_id: string
        }
        Update: {
          hotel_id?: string
          position?: number
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hotel2_highlight_tags_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "hotel2_highlight_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "highlight_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      hotels: {
        Row: {
          address: string | null
          address_fr: string | null
          address_he: string | null
          amenities: string[] | null
          amenities_fr: string[] | null
          amenities_he: string[] | null
          city: string | null
          city_fr: string | null
          city_he: string | null
          commission_rate: number | null
          contact_email: string | null
          contact_instagram: string | null
          contact_phone: string | null
          contact_website: string | null
          created_at: string | null
          faqs: Json | null
          hero_image: string | null
          highlights: string[] | null
          highlights_fr: string[] | null
          highlights_he: string[] | null
          id: string
          latitude: number | null
          longitude: number | null
          meta_description_en: string | null
          meta_description_fr: string | null
          meta_description_he: string | null
          name: string
          name_fr: string | null
          name_he: string | null
          og_description_en: string | null
          og_description_fr: string | null
          og_description_he: string | null
          og_image: string | null
          og_title_en: string | null
          og_title_fr: string | null
          og_title_he: string | null
          photos: string[] | null
          region: string | null
          region_fr: string | null
          region_he: string | null
          seo_title_en: string | null
          seo_title_fr: string | null
          seo_title_he: string | null
          slug: string
          status: Database["public"]["Enums"]["hotel_status"] | null
          story: string | null
          story_fr: string | null
          story_he: string | null
          updated_at: string | null
          visibility: string | null
        }
        Insert: {
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          amenities?: string[] | null
          amenities_fr?: string[] | null
          amenities_he?: string[] | null
          city?: string | null
          city_fr?: string | null
          city_he?: string | null
          commission_rate?: number | null
          contact_email?: string | null
          contact_instagram?: string | null
          contact_phone?: string | null
          contact_website?: string | null
          created_at?: string | null
          faqs?: Json | null
          hero_image?: string | null
          highlights?: string[] | null
          highlights_fr?: string[] | null
          highlights_he?: string[] | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          name: string
          name_fr?: string | null
          name_he?: string | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          photos?: string[] | null
          region?: string | null
          region_fr?: string | null
          region_he?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          slug: string
          status?: Database["public"]["Enums"]["hotel_status"] | null
          story?: string | null
          story_fr?: string | null
          story_he?: string | null
          updated_at?: string | null
          visibility?: string | null
        }
        Update: {
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          amenities?: string[] | null
          amenities_fr?: string[] | null
          amenities_he?: string[] | null
          city?: string | null
          city_fr?: string | null
          city_he?: string | null
          commission_rate?: number | null
          contact_email?: string | null
          contact_instagram?: string | null
          contact_phone?: string | null
          contact_website?: string | null
          created_at?: string | null
          faqs?: Json | null
          hero_image?: string | null
          highlights?: string[] | null
          highlights_fr?: string[] | null
          highlights_he?: string[] | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          name?: string
          name_fr?: string | null
          name_he?: string | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          photos?: string[] | null
          region?: string | null
          region_fr?: string | null
          region_he?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["hotel_status"] | null
          story?: string | null
          story_fr?: string | null
          story_he?: string | null
          updated_at?: string | null
          visibility?: string | null
        }
        Relationships: []
      }
      hotels2: {
        Row: {
          address: string | null
          address_fr: string | null
          address_he: string | null
          adults_only: boolean
          amenities: string[] | null
          amenities_fr: string[] | null
          amenities_he: string[] | null
          cancellation_policy: string | null
          check_in_time: string | null
          check_out_time: string | null
          city: string | null
          city_fr: string | null
          city_he: string | null
          commission_rate: number | null
          contact_email: string | null
          contact_instagram: string | null
          contact_phone: string | null
          contact_website: string | null
          country_code: string | null
          created_at: string | null
          cut_off: string | null
          description_location: string | null
          description_location_fr: string | null
          description_location_he: string | null
          description_room: string | null
          description_room_fr: string | null
          description_room_he: string | null
          extra_conditions: string | null
          faqs: Json | null
          hero_image: string | null
          highlights: string[] | null
          highlights_fr: string[] | null
          highlights_he: string[] | null
          hyperguest_extras: Json | null
          hyperguest_facilities: Json | null
          hyperguest_imported_at: string | null
          hyperguest_property_id: string | null
          id: string
          latitude: number | null
          longitude: number | null
          max_child_age: number | null
          max_infant_age: number | null
          max_stay: number | null
          meta_description_en: string | null
          meta_description_fr: string | null
          meta_description_he: string | null
          min_stay: number | null
          name: string
          name_fr: string | null
          name_he: string | null
          number_of_rooms: number | null
          og_description_en: string | null
          og_description_fr: string | null
          og_description_he: string | null
          og_image: string | null
          og_title_en: string | null
          og_title_fr: string | null
          og_title_he: string | null
          photos: string[] | null
          practical_info: Json | null
          preferred_board_type: string | null
          nearby_standalone_ids: string[]
          property_type: string | null
          region: string | null
          region_fr: string | null
          region_he: string | null
          region_id: string | null
          room_capacities: Json | null
          seo_title_en: string | null
          seo_title_fr: string | null
          seo_title_he: string | null
          slug: string
          star_rating: number | null
          status: Database["public"]["Enums"]["hotel_status"] | null
          story: string | null
          story_fr: string | null
          story_he: string | null
          supported_cards: Json | null
          timezone: string | null
          updated_at: string | null
          utc_offset: number | null
          visibility: string | null
        }
        Insert: {
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          adults_only?: boolean
          amenities?: string[] | null
          amenities_fr?: string[] | null
          amenities_he?: string[] | null
          cancellation_policy?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          city?: string | null
          city_fr?: string | null
          city_he?: string | null
          commission_rate?: number | null
          contact_email?: string | null
          contact_instagram?: string | null
          contact_phone?: string | null
          contact_website?: string | null
          country_code?: string | null
          created_at?: string | null
          cut_off?: string | null
          description_location?: string | null
          description_location_fr?: string | null
          description_location_he?: string | null
          description_room?: string | null
          description_room_fr?: string | null
          description_room_he?: string | null
          extra_conditions?: string | null
          faqs?: Json | null
          hero_image?: string | null
          highlights?: string[] | null
          highlights_fr?: string[] | null
          highlights_he?: string[] | null
          hyperguest_extras?: Json | null
          hyperguest_facilities?: Json | null
          hyperguest_imported_at?: string | null
          hyperguest_property_id?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          max_child_age?: number | null
          max_infant_age?: number | null
          max_stay?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          min_stay?: number | null
          name: string
          name_fr?: string | null
          name_he?: string | null
          number_of_rooms?: number | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          photos?: string[] | null
          practical_info?: Json | null
          preferred_board_type?: string | null
          nearby_standalone_ids?: string[]
          property_type?: string | null
          region?: string | null
          region_fr?: string | null
          region_he?: string | null
          region_id?: string | null
          room_capacities?: Json | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          slug: string
          star_rating?: number | null
          status?: Database["public"]["Enums"]["hotel_status"] | null
          story?: string | null
          story_fr?: string | null
          story_he?: string | null
          supported_cards?: Json | null
          timezone?: string | null
          updated_at?: string | null
          utc_offset?: number | null
          visibility?: string | null
        }
        Update: {
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          adults_only?: boolean
          amenities?: string[] | null
          amenities_fr?: string[] | null
          amenities_he?: string[] | null
          cancellation_policy?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          city?: string | null
          city_fr?: string | null
          city_he?: string | null
          commission_rate?: number | null
          contact_email?: string | null
          contact_instagram?: string | null
          contact_phone?: string | null
          contact_website?: string | null
          country_code?: string | null
          created_at?: string | null
          cut_off?: string | null
          description_location?: string | null
          description_location_fr?: string | null
          description_location_he?: string | null
          description_room?: string | null
          description_room_fr?: string | null
          description_room_he?: string | null
          extra_conditions?: string | null
          faqs?: Json | null
          hero_image?: string | null
          highlights?: string[] | null
          highlights_fr?: string[] | null
          highlights_he?: string[] | null
          hyperguest_extras?: Json | null
          hyperguest_facilities?: Json | null
          hyperguest_imported_at?: string | null
          hyperguest_property_id?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          max_child_age?: number | null
          max_infant_age?: number | null
          max_stay?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          min_stay?: number | null
          name?: string
          name_fr?: string | null
          name_he?: string | null
          number_of_rooms?: number | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          photos?: string[] | null
          practical_info?: Json | null
          preferred_board_type?: string | null
          nearby_standalone_ids?: string[]
          property_type?: string | null
          region?: string | null
          region_fr?: string | null
          region_he?: string | null
          region_id?: string | null
          room_capacities?: Json | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          slug?: string
          star_rating?: number | null
          status?: Database["public"]["Enums"]["hotel_status"] | null
          story?: string | null
          story_fr?: string | null
          story_he?: string | null
          supported_cards?: Json | null
          timezone?: string | null
          updated_at?: string | null
          utc_offset?: number | null
          visibility?: string | null
        }
        Relationships: []
      }
      itineraries: {
        Row: {
          client_name: string
          created_at: string
          id: string
          itinerary_content: Json
          password: string
        }
        Insert: {
          client_name: string
          created_at?: string
          id?: string
          itinerary_content?: Json
          password: string
        }
        Update: {
          client_name?: string
          created_at?: string
          id?: string
          itinerary_content?: Json
          password?: string
        }
        Relationships: []
      }
      itinerary_requests: {
        Row: {
          amount: number | null
          budget_hint: string | null
          created_at: string
          currency: string
          customer_email: string
          customer_name: string
          customer_phone: string | null
          description: string | null
          id: string
          internal_notes: string | null
          lead_id: string | null
          moods: string[] | null
          occasion: string | null
          party_size: string | null
          payment_status: string
          region: string | null
          requested_dates: string | null
          timing: string | null
          updated_at: string
          workflow_status: string
        }
        Insert: {
          amount?: number | null
          budget_hint?: string | null
          created_at?: string
          currency?: string
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          description?: string | null
          id?: string
          internal_notes?: string | null
          lead_id?: string | null
          moods?: string[] | null
          occasion?: string | null
          party_size?: string | null
          payment_status?: string
          region?: string | null
          requested_dates?: string | null
          timing?: string | null
          updated_at?: string
          workflow_status?: string
        }
        Update: {
          amount?: number | null
          budget_hint?: string | null
          created_at?: string
          currency?: string
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          description?: string | null
          id?: string
          internal_notes?: string | null
          lead_id?: string | null
          moods?: string[] | null
          occasion?: string | null
          party_size?: string | null
          payment_status?: string
          region?: string | null
          requested_dates?: string | null
          timing?: string | null
          updated_at?: string
          workflow_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "itinerary_requests_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_posts: {
        Row: {
          author_name: string
          category: Database["public"]["Enums"]["journal_category"]
          content_en: string
          content_he: string | null
          cover_image: string | null
          created_at: string
          excerpt_en: string | null
          excerpt_he: string | null
          id: string
          meta_description_en: string | null
          meta_description_fr: string | null
          meta_description_he: string | null
          og_description_en: string | null
          og_description_fr: string | null
          og_description_he: string | null
          og_image: string | null
          og_title_en: string | null
          og_title_fr: string | null
          og_title_he: string | null
          published_at: string | null
          seo_title_en: string | null
          seo_title_fr: string | null
          seo_title_he: string | null
          slug: string
          status: Database["public"]["Enums"]["hotel_status"]
          title_en: string
          title_he: string | null
          updated_at: string
        }
        Insert: {
          author_name?: string
          category: Database["public"]["Enums"]["journal_category"]
          content_en: string
          content_he?: string | null
          cover_image?: string | null
          created_at?: string
          excerpt_en?: string | null
          excerpt_he?: string | null
          id?: string
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          published_at?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          slug: string
          status?: Database["public"]["Enums"]["hotel_status"]
          title_en: string
          title_he?: string | null
          updated_at?: string
        }
        Update: {
          author_name?: string
          category?: Database["public"]["Enums"]["journal_category"]
          content_en?: string
          content_he?: string | null
          cover_image?: string | null
          created_at?: string
          excerpt_en?: string | null
          excerpt_he?: string | null
          id?: string
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          published_at?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["hotel_status"]
          title_en?: string
          title_he?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          assigned_to: string | null
          city: string | null
          company_name: string | null
          converted_user_id: string | null
          country: string | null
          created_at: string
          cta_id: string | null
          email: string | null
          email_normalized: string | null
          first_name: string | null
          group_size: string | null
          id: string
          interests: string[] | null
          is_b2b: boolean | null
          last_name: string | null
          linked_at: string | null
          marketing_opt_in: boolean | null
          message: string | null
          metadata: Json | null
          name: string | null
          notes: string | null
          phone: string | null
          preferred_dates: string | null
          property_name: string | null
          property_type: string | null
          request_type: string | null
          source: string
          status: string | null
          subject: string | null
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          city?: string | null
          company_name?: string | null
          converted_user_id?: string | null
          country?: string | null
          created_at?: string
          cta_id?: string | null
          email: string
          email_normalized?: string | null
          first_name?: string | null
          group_size?: string | null
          id?: string
          interests?: string[] | null
          is_b2b?: boolean | null
          last_name?: string | null
          linked_at?: string | null
          marketing_opt_in?: boolean | null
          message?: string | null
          metadata?: Json | null
          name?: string | null
          notes?: string | null
          phone?: string | null
          preferred_dates?: string | null
          property_name?: string | null
          property_type?: string | null
          request_type?: string | null
          source: string
          status?: string | null
          subject?: string | null
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          city?: string | null
          company_name?: string | null
          converted_user_id?: string | null
          country?: string | null
          created_at?: string
          cta_id?: string | null
          email?: string
          email_normalized?: string | null
          first_name?: string | null
          group_size?: string | null
          id?: string
          interests?: string[] | null
          is_b2b?: boolean | null
          last_name?: string | null
          linked_at?: string | null
          marketing_opt_in?: boolean | null
          message?: string | null
          metadata?: Json | null
          name?: string | null
          notes?: string | null
          phone?: string | null
          preferred_dates?: string | null
          property_name?: string | null
          property_type?: string | null
          request_type?: string | null
          source?: string
          status?: string | null
          subject?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      loyalty_points: {
        Row: {
          action: string
          created_at: string | null
          description: string | null
          id: string
          points: number
          reference_id: string | null
          reference_type: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string | null
          description?: string | null
          id?: string
          points: number
          reference_id?: string | null
          reference_type?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string | null
          description?: string | null
          id?: string
          points?: number
          reference_id?: string | null
          reference_type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      packages: {
        Row: {
          created_at: string
          description_short: string | null
          discount_type: string
          discount_value: number
          experience_id: string
          hotel_id: string
          id: string
          min_nights: number | null
          name: string
          status: string
          updated_at: string
          valid_until: string | null
        }
        Insert: {
          created_at?: string
          description_short?: string | null
          discount_type: string
          discount_value: number
          experience_id: string
          hotel_id: string
          id?: string
          min_nights?: number | null
          name: string
          status?: string
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          created_at?: string
          description_short?: string | null
          discount_type?: string
          discount_value?: number
          experience_id?: string
          hotel_id?: string
          id?: string
          min_nights?: number | null
          name?: string
          status?: string
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "packages_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "packages_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      participants: {
        Row: {
          created_at: string
          dossier_id: string
          id: string
          prenom: string
        }
        Insert: {
          created_at?: string
          dossier_id: string
          id?: string
          prenom: string
        }
        Update: {
          created_at?: string
          dossier_id?: string
          id?: string
          prenom?: string
        }
        Relationships: [
          {
            foreignKeyName: "participants_dossier_id_fkey"
            columns: ["dossier_id"]
            isOneToOne: false
            referencedRelation: "dossiers_voyage"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_code_redemptions: {
        Row: {
          amount_discounted: number
          booking_id: string | null
          email: string
          id: string
          promo_code_id: string
          redeemed_at: string
        }
        Insert: {
          amount_discounted?: number
          booking_id?: string | null
          email: string
          id?: string
          promo_code_id: string
          redeemed_at?: string
        }
        Update: {
          amount_discounted?: number
          booking_id?: string | null
          email?: string
          id?: string
          promo_code_id?: string
          redeemed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promo_code_redemptions_promo_code_id_fkey"
            columns: ["promo_code_id"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          code: string
          created_at: string
          discount_amount: number | null
          discount_pct: number | null
          discount_type: string
          kind: string
          scope: string
          owner_email: string | null
          source_booking_hg_id: string | null
          credit_nights: number | null
          credit_notified_at: string | null
          deactivated_reason: string | null
          id: string
          is_active: boolean
          max_uses: number | null
          updated_at: string
          used_count: number
          valid_from: string
          valid_until: string
        }
        Insert: {
          code: string
          created_at?: string
          discount_amount?: number | null
          discount_pct?: number | null
          discount_type?: string
          kind?: string
          scope?: string
          owner_email?: string | null
          source_booking_hg_id?: string | null
          credit_nights?: number | null
          credit_notified_at?: string | null
          deactivated_reason?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          updated_at?: string
          used_count?: number
          valid_from?: string
          valid_until: string
        }
        Update: {
          code?: string
          created_at?: string
          discount_amount?: number | null
          discount_pct?: number | null
          discount_type?: string
          kind?: string
          scope?: string
          owner_email?: string | null
          source_booking_hg_id?: string | null
          credit_nights?: number | null
          credit_notified_at?: string | null
          deactivated_reason?: string | null
          id?: string
          is_active?: boolean
          max_uses?: number | null
          updated_at?: string
          used_count?: number
          valid_from?: string
          valid_until?: string
        }
        Relationships: []
      }
      propositions: {
        Row: {
          adresse: string | null
          categorie_id: string | null
          commission_pourcentage: number | null
          created_at: string
          description: string | null
          description_en: string | null
          description_he: string | null
          experience_id: string | null
          hotel_id: string | null
          id: string
          lien_reservation: string | null
          mode_reservation: string
          nom_hotel: string | null
          nom_hotel_en: string | null
          nom_hotel_he: string | null
          photo_url: string | null
          prix_achat: number | null
          prix_client: number | null
          region: string | null
          region_id: string | null
          standalone_experience_id: string | null
          statut: string
          tags: string[] | null
          titre: string
          titre_en: string | null
          titre_he: string | null
          updated_at: string
          ville: string | null
          ville_en: string | null
          ville_he: string | null
        }
        Insert: {
          adresse?: string | null
          categorie_id?: string | null
          commission_pourcentage?: number | null
          created_at?: string
          description?: string | null
          description_en?: string | null
          description_he?: string | null
          experience_id?: string | null
          hotel_id?: string | null
          id?: string
          lien_reservation?: string | null
          mode_reservation?: string
          nom_hotel?: string | null
          nom_hotel_en?: string | null
          nom_hotel_he?: string | null
          photo_url?: string | null
          prix_achat?: number | null
          prix_client?: number | null
          region?: string | null
          region_id?: string | null
          standalone_experience_id?: string | null
          statut?: string
          tags?: string[] | null
          titre: string
          titre_en?: string | null
          titre_he?: string | null
          updated_at?: string
          ville?: string | null
          ville_en?: string | null
          ville_he?: string | null
        }
        Update: {
          adresse?: string | null
          categorie_id?: string | null
          commission_pourcentage?: number | null
          created_at?: string
          description?: string | null
          description_en?: string | null
          description_he?: string | null
          experience_id?: string | null
          hotel_id?: string | null
          id?: string
          lien_reservation?: string | null
          mode_reservation?: string
          nom_hotel?: string | null
          nom_hotel_en?: string | null
          nom_hotel_he?: string | null
          photo_url?: string | null
          prix_achat?: number | null
          prix_client?: number | null
          region?: string | null
          region_id?: string | null
          standalone_experience_id?: string | null
          statut?: string
          tags?: string[] | null
          titre?: string
          titre_en?: string | null
          titre_he?: string | null
          updated_at?: string
          ville?: string | null
          ville_en?: string | null
          ville_he?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "propositions_categorie_id_fkey"
            columns: ["categorie_id"]
            isOneToOne: false
            referencedRelation: "swipe_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propositions_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propositions_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propositions_standalone_experience_id_fkey"
            columns: ["standalone_experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      providers: {
        Row: {
          cancellation_weather_policy: string | null
          conditions: string | null
          created_at: string
          email: string | null
          id: string
          internal_notes: string | null
          is_active: boolean
          language: string | null
          name: string
          policy_validated: boolean
          updated_at: string
          whatsapp: string | null
        }
        Insert: {
          cancellation_weather_policy?: string | null
          conditions?: string | null
          created_at?: string
          email?: string | null
          id?: string
          internal_notes?: string | null
          is_active?: boolean
          language?: string | null
          name: string
          policy_validated?: boolean
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          cancellation_weather_policy?: string | null
          conditions?: string | null
          created_at?: string
          email?: string | null
          id?: string
          internal_notes?: string | null
          is_active?: boolean
          language?: string | null
          name?: string
          policy_validated?: boolean
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      region_zones: {
        Row: {
          display_order: number
          name: string
          name_fr: string
          name_he: string
          slug: string
        }
        Insert: {
          display_order?: number
          name: string
          name_fr: string
          name_he: string
          slug: string
        }
        Update: {
          display_order?: number
          name?: string
          name_fr?: string
          name_he?: string
          slug?: string
        }
        Relationships: []
      }
      regions: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          name: string
          name_fr: string
          name_he: string
          slug: string
          updated_at: string
          zone_slug: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name: string
          name_fr: string
          name_he: string
          slug: string
          updated_at?: string
          zone_slug: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: string
          name_fr?: string
          name_he?: string
          slug?: string
          updated_at?: string
          zone_slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "regions_zone_slug_fkey"
            columns: ["zone_slug"]
            isOneToOne: false
            referencedRelation: "region_zones"
            referencedColumns: ["slug"]
          },
        ]
      }
      review_requests: {
        Row: {
          booking_id: string
          booking_type: string
          channel: string
          created_at: string
          id: string
          lang: string | null
          reminded_at: string | null
          review_id: string | null
          sent_at: string
          status: string
          submitted_at: string | null
          token: string
        }
        Insert: {
          booking_id: string
          booking_type: string
          channel: string
          created_at?: string
          id?: string
          lang?: string | null
          reminded_at?: string | null
          review_id?: string | null
          sent_at?: string
          status?: string
          submitted_at?: string | null
          token?: string
        }
        Update: {
          booking_id?: string
          booking_type?: string
          channel?: string
          created_at?: string
          id?: string
          lang?: string | null
          reminded_at?: string | null
          review_id?: string | null
          sent_at?: string
          status?: string
          submitted_at?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_requests_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          booking_id: string | null
          booking_type: string | null
          comment: string | null
          consent_to_publish: boolean
          created_at: string
          customer_email: string | null
          customer_first_name: string
          customer_last_initial: string | null
          customer_phone: string | null
          customer_user_id: string | null
          experience2_id: string | null
          hidden_reason: string | null
          id: string
          is_pinned: boolean
          lang: string | null
          moderation_status: string
          photo_url: string | null
          provider_id: string | null
          rating: number | null
          review_date: string | null
          scope: string
          source: string
          staff_reply: string | null
          staff_reply_at: string | null
          standalone_experience_id: string | null
          traces_awarded: boolean
          updated_at: string
        }
        Insert: {
          booking_id?: string | null
          booking_type?: string | null
          comment?: string | null
          consent_to_publish?: boolean
          created_at?: string
          customer_email?: string | null
          customer_first_name: string
          customer_last_initial?: string | null
          customer_phone?: string | null
          customer_user_id?: string | null
          experience2_id?: string | null
          hidden_reason?: string | null
          id?: string
          is_pinned?: boolean
          lang?: string | null
          moderation_status?: string
          photo_url?: string | null
          provider_id?: string | null
          rating?: number | null
          review_date?: string | null
          scope: string
          source: string
          staff_reply?: string | null
          staff_reply_at?: string | null
          standalone_experience_id?: string | null
          traces_awarded?: boolean
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          booking_type?: string | null
          comment?: string | null
          consent_to_publish?: boolean
          created_at?: string
          customer_email?: string | null
          customer_first_name?: string
          customer_last_initial?: string | null
          customer_phone?: string | null
          customer_user_id?: string | null
          experience2_id?: string | null
          hidden_reason?: string | null
          id?: string
          is_pinned?: boolean
          lang?: string | null
          moderation_status?: string
          photo_url?: string | null
          provider_id?: string | null
          rating?: number | null
          review_date?: string | null
          scope?: string
          source?: string
          staff_reply?: string | null
          staff_reply_at?: string | null
          standalone_experience_id?: string | null
          traces_awarded?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_experience2_id_fkey"
            columns: ["experience2_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_standalone_experience_id_fkey"
            columns: ["standalone_experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_carts: {
        Row: {
          checkin: string | null
          checkout: string | null
          created_at: string
          experience_id: string
          id: string
          notes: string | null
          party_size: number | null
          reminder_hours: number | null
          reminder_sent_at: string | null
          room_code: string | null
          room_name: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          checkin?: string | null
          checkout?: string | null
          created_at?: string
          experience_id: string
          id?: string
          notes?: string | null
          party_size?: number | null
          reminder_hours?: number | null
          reminder_sent_at?: string | null
          room_code?: string | null
          room_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          checkin?: string | null
          checkout?: string | null
          created_at?: string
          experience_id?: string
          id?: string
          notes?: string | null
          party_size?: number | null
          reminder_hours?: number | null
          reminder_sent_at?: string | null
          room_code?: string | null
          room_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_carts_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_booking_payments: {
        Row: {
          amount: number
          booking_id: string
          checkout_url: string | null
          created_at: string
          currency: string
          id: string
          kind: string
          paid_at: string | null
          revolut_order_id: string | null
          status: string
        }
        Insert: {
          amount: number
          booking_id: string
          checkout_url?: string | null
          created_at?: string
          currency?: string
          id?: string
          kind?: string
          paid_at?: string | null
          revolut_order_id?: string | null
          status?: string
        }
        Update: {
          amount?: number
          booking_id?: string
          checkout_url?: string | null
          created_at?: string
          currency?: string
          id?: string
          kind?: string
          paid_at?: string | null
          revolut_order_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "standalone_booking_payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "standalone_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_bookings: {
        Row: {
          adults_count: number | null
          booking_date: string
          cancelled_at: string | null
          channel: string | null
          channel_detail: string | null
          children_count: number | null
          confirmation_email_sent_at: string | null
          confirmation_token: string | null
          created_at: string | null
          currency: string
          custom_address: string | null
          custom_experience_title: string | null
          custom_regulations: string | null
          customer_email: string
          customer_name: string
          customer_phone: string | null
          deposit_amount: number | null
          extras: Json | null
          id: string
          internal_notes: string | null
          is_cancelled: boolean | null
          lead_id: string | null
          party_size: number
          payment_status: string | null
          preferred_lang: string | null
          provider_id: string | null
          rate_option: Json | null
          refund_amount: number | null
          refunded_at: string | null
          revolut_order_id: string | null
          revolut_public_id: string | null
          revolut_refund_id: string | null
          sell_price: number
          source: string
          standalone_experience_id: string | null
          status: string
          supplier_cost: number | null
          supplier_name: string | null
          supplier_payment_status: string
          time_slot: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          adults_count?: number | null
          booking_date: string
          cancelled_at?: string | null
          channel?: string | null
          channel_detail?: string | null
          children_count?: number | null
          confirmation_email_sent_at?: string | null
          confirmation_token?: string | null
          created_at?: string | null
          currency?: string
          custom_address?: string | null
          custom_experience_title?: string | null
          custom_regulations?: string | null
          customer_email: string
          customer_name: string
          customer_phone?: string | null
          deposit_amount?: number | null
          extras?: Json | null
          id?: string
          internal_notes?: string | null
          is_cancelled?: boolean | null
          lead_id?: string | null
          party_size?: number
          payment_status?: string | null
          preferred_lang?: string | null
          provider_id?: string | null
          rate_option?: Json | null
          refund_amount?: number | null
          refunded_at?: string | null
          revolut_order_id?: string | null
          revolut_public_id?: string | null
          revolut_refund_id?: string | null
          sell_price?: number
          source?: string
          standalone_experience_id?: string | null
          status?: string
          supplier_cost?: number | null
          supplier_name?: string | null
          supplier_payment_status?: string
          time_slot?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          adults_count?: number | null
          booking_date?: string
          cancelled_at?: string | null
          channel?: string | null
          channel_detail?: string | null
          children_count?: number | null
          confirmation_email_sent_at?: string | null
          confirmation_token?: string | null
          created_at?: string | null
          currency?: string
          custom_address?: string | null
          custom_experience_title?: string | null
          custom_regulations?: string | null
          customer_email?: string
          customer_name?: string
          customer_phone?: string | null
          deposit_amount?: number | null
          extras?: Json | null
          id?: string
          internal_notes?: string | null
          is_cancelled?: boolean | null
          lead_id?: string | null
          party_size?: number
          payment_status?: string | null
          preferred_lang?: string | null
          provider_id?: string | null
          rate_option?: Json | null
          refund_amount?: number | null
          refunded_at?: string | null
          revolut_order_id?: string | null
          revolut_public_id?: string | null
          revolut_refund_id?: string | null
          sell_price?: number
          source?: string
          standalone_experience_id?: string | null
          status?: string
          supplier_cost?: number | null
          supplier_name?: string | null
          supplier_payment_status?: string
          time_slot?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "standalone_bookings_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standalone_bookings_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standalone_bookings_standalone_experience_id_fkey"
            columns: ["standalone_experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_experience_highlight_tags: {
        Row: {
          experience_id: string
          position: number
          tag_id: string
        }
        Insert: {
          experience_id: string
          position?: number
          tag_id: string
        }
        Update: {
          experience_id?: string
          position?: number
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "standalone_experience_highlight_tags_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standalone_experience_highlight_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "highlight_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_experience_includes: {
        Row: {
          created_at: string | null
          experience_id: string
          icon_url: string | null
          id: string
          order_index: number
          published: boolean
          title: string
          title_fr: string | null
          title_he: string | null
        }
        Insert: {
          created_at?: string | null
          experience_id: string
          icon_url?: string | null
          id?: string
          order_index?: number
          published?: boolean
          title: string
          title_fr?: string | null
          title_he?: string | null
        }
        Update: {
          created_at?: string | null
          experience_id?: string
          icon_url?: string | null
          id?: string
          order_index?: number
          published?: boolean
          title?: string
          title_fr?: string | null
          title_he?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "standalone_experience_includes_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_experience_price_variants: {
        Row: {
          created_at: string
          currency: string
          duration_label: string
          duration_minutes: number | null
          experience_id: string
          id: string
          is_active: boolean
          max_capacity: number
          purchase_price: number | null
          sale_price: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          duration_label: string
          duration_minutes?: number | null
          experience_id: string
          id?: string
          is_active?: boolean
          max_capacity: number
          purchase_price?: number | null
          sale_price: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          duration_label?: string
          duration_minutes?: number | null
          experience_id?: string
          id?: string
          is_active?: boolean
          max_capacity?: number
          purchase_price?: number | null
          sale_price?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "standalone_experience_price_variants_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_experience_requests: {
        Row: {
          adults: number
          children: number
          created_at: string
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          desired_time_period: string | null
          desired_time_value: string | null
          experience_id: string | null
          id: string
          internal_notes: string | null
          is_urgent: boolean
          language: string | null
          message: string | null
          notified_at: string | null
          party_max: number | null
          preferred_city: string | null
          price_variant_id: string | null
          provider_responded_at: string | null
          requested_date: string | null
          requested_duration_minutes: number | null
          selected_extras: Json | null
          sent_to_provider_at: string | null
          source: string | null
          status: string
          updated_at: string
        }
        Insert: {
          adults?: number
          children?: number
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          desired_time_period?: string | null
          desired_time_value?: string | null
          experience_id?: string | null
          id?: string
          internal_notes?: string | null
          is_urgent?: boolean
          language?: string | null
          message?: string | null
          notified_at?: string | null
          party_max?: number | null
          preferred_city?: string | null
          price_variant_id?: string | null
          provider_responded_at?: string | null
          requested_date?: string | null
          requested_duration_minutes?: number | null
          selected_extras?: Json | null
          sent_to_provider_at?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          adults?: number
          children?: number
          created_at?: string
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          desired_time_period?: string | null
          desired_time_value?: string | null
          experience_id?: string | null
          id?: string
          internal_notes?: string | null
          is_urgent?: boolean
          language?: string | null
          message?: string | null
          notified_at?: string | null
          party_max?: number | null
          preferred_city?: string | null
          price_variant_id?: string | null
          provider_responded_at?: string | null
          requested_date?: string | null
          requested_duration_minutes?: number | null
          selected_extras?: Json | null
          sent_to_provider_at?: string | null
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "standalone_experience_requests_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standalone_experience_requests_price_variant_id_fkey"
            columns: ["price_variant_id"]
            isOneToOne: false
            referencedRelation: "standalone_experience_price_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_experience_suppliers: {
        Row: {
          created_at: string | null
          experience_id: string
          id: string
          is_active: boolean
          is_primary: boolean
          price: number
          provider_id: string | null
          sort_order: number
          supplier_name: string
          updated_at: string | null
          whatsapp: string | null
        }
        Insert: {
          created_at?: string | null
          experience_id: string
          id?: string
          is_active?: boolean
          is_primary?: boolean
          price: number
          provider_id?: string | null
          sort_order?: number
          supplier_name: string
          updated_at?: string | null
          whatsapp?: string | null
        }
        Update: {
          created_at?: string | null
          experience_id?: string
          id?: string
          is_active?: boolean
          is_primary?: boolean
          price?: number
          provider_id?: string | null
          sort_order?: number
          supplier_name?: string
          updated_at?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "standalone_experience_suppliers_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standalone_experience_suppliers_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_experience_mood_presentations: {
        Row: {
          category_id: string
          experience_id: string
          created_at: string
          id: string
          updated_at: string
          title: string | null
          title_fr: string | null
          title_he: string | null
          subtitle: string | null
          subtitle_fr: string | null
          subtitle_he: string | null
          long_copy: string | null
          long_copy_fr: string | null
          long_copy_he: string | null
          cover_image: string | null
        }
        Insert: {
          category_id: string
          experience_id: string
          created_at?: string
          id?: string
          updated_at?: string
          title?: string | null
          title_fr?: string | null
          title_he?: string | null
          subtitle?: string | null
          subtitle_fr?: string | null
          subtitle_he?: string | null
          long_copy?: string | null
          long_copy_fr?: string | null
          long_copy_he?: string | null
          cover_image?: string | null
        }
        Update: {
          category_id?: string
          experience_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          title?: string | null
          title_fr?: string | null
          title_he?: string | null
          subtitle?: string | null
          subtitle_fr?: string | null
          subtitle_he?: string | null
          long_copy?: string | null
          long_copy_fr?: string | null
          long_copy_he?: string | null
          cover_image?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "standalone_experience_mood_presentations_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standalone_experience_mood_presentations_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_experiences: {
        Row: {
          meeting_point: string | null
          meeting_point_fr: string | null
          meeting_point_he: string | null
          know_before_you_go: string | null
          know_before_you_go_fr: string | null
          know_before_you_go_he: string | null
          day_contact_name: string | null
          day_contact_phone: string | null
          day_contact_language: string | null
          contingency_note: string | null
          contingency_note_fr: string | null
          contingency_note_he: string | null
          booking_channel: string | null
          requires_entry_ticket: boolean
          arrive_minutes_before: number | null
          accessibility_info: string | null
          accessibility_info_he: string | null
          address: string | null
          address_fr: string | null
          address_he: string | null
          availability_end_date: string | null
          availability_mode: string | null
          available_days: Json | null
          base_price: number | null
          base_price_child: number | null
          base_price_type: string | null
          blocked_dates: Json | null
          cancellation_policy: string | null
          cancellation_policy_fr: string | null
          cancellation_policy_he: string | null
          category_id: string | null
          category_ids: Json | null
          city: string | null
          city_fr: string | null
          city_he: string | null
          created_at: string | null
          crew_included: boolean | null
          currency: string | null
          departure_location: string | null
          deposit_amount: number | null
          deposit_type: string
          display_order: number | null
          duration: string | null
          duration_fr: string | null
          duration_he: string | null
          featured_on_home: boolean | null
          good_to_know: Json | null
          good_to_know_he: Json | null
          google_maps_link: string | null
          has_child_price: boolean | null
          has_rate_options: boolean
          has_time_slots: boolean | null
          hero_image: string | null
          highlight_tags: Json | null
          home_display_order: number | null
          id: string
          includes: Json | null
          includes_he: Json | null
          is_bookable: boolean
          is_featured: boolean
          latitude: number | null
          lead_time_days: number | null
          long_copy: string | null
          long_copy_fr: string | null
          long_copy_he: string | null
          longitude: number | null
          markup_percent: number | null
          max_party: number | null
          meta_description_en: string | null
          meta_description_fr: string | null
          meta_description_he: string | null
          min_party: number | null
          not_includes: Json | null
          not_includes_he: Json | null
          og_description_en: string | null
          og_description_fr: string | null
          og_description_he: string | null
          og_image: string | null
          og_title_en: string | null
          og_title_fr: string | null
          og_title_he: string | null
          original_price: number | null
          photos: Json | null
          practical_info: Json | null
          provider_id: string | null
          region: string | null
          region_fr: string | null
          region_he: string | null
          region_id: string | null
          region_type: string | null
          seo_title_en: string | null
          seo_title_fr: string | null
          seo_title_he: string | null
          show_on_v3_only: boolean
          skipper_included: boolean | null
          slug: string
          status: string
          subtitle: string | null
          subtitle_fr: string | null
          subtitle_he: string | null
          supplier_boat_name: string | null
          supplier_booking_url: string | null
          supplier_contact: string | null
          supplier_name: string | null
          supplier_payment_method: string | null
          supplier_price_adult: number | null
          supplier_price_child: number | null
          thumbnail_image: string | null
          time_slots: Json | null
          title: string | null
          title_fr: string | null
          title_he: string | null
          updated_at: string | null
          whitelisted_dates: Json | null
        }
        Insert: {
          meeting_point?: string | null
          meeting_point_fr?: string | null
          meeting_point_he?: string | null
          know_before_you_go?: string | null
          know_before_you_go_fr?: string | null
          know_before_you_go_he?: string | null
          day_contact_name?: string | null
          day_contact_phone?: string | null
          day_contact_language?: string | null
          contingency_note?: string | null
          contingency_note_fr?: string | null
          contingency_note_he?: string | null
          booking_channel?: string | null
          requires_entry_ticket?: boolean
          arrive_minutes_before?: number | null
          accessibility_info?: string | null
          accessibility_info_he?: string | null
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          availability_end_date?: string | null
          availability_mode?: string | null
          available_days?: Json | null
          base_price?: number | null
          base_price_child?: number | null
          base_price_type?: string | null
          blocked_dates?: Json | null
          cancellation_policy?: string | null
          cancellation_policy_fr?: string | null
          cancellation_policy_he?: string | null
          category_id?: string | null
          category_ids?: Json | null
          city?: string | null
          city_fr?: string | null
          city_he?: string | null
          created_at?: string | null
          crew_included?: boolean | null
          currency?: string | null
          departure_location?: string | null
          deposit_amount?: number | null
          deposit_type?: string
          display_order?: number | null
          duration?: string | null
          duration_fr?: string | null
          duration_he?: string | null
          featured_on_home?: boolean | null
          good_to_know?: Json | null
          good_to_know_he?: Json | null
          google_maps_link?: string | null
          has_child_price?: boolean | null
          has_rate_options?: boolean
          has_time_slots?: boolean | null
          hero_image?: string | null
          highlight_tags?: Json | null
          home_display_order?: number | null
          id?: string
          includes?: Json | null
          includes_he?: Json | null
          is_bookable?: boolean
          is_featured?: boolean
          latitude?: number | null
          lead_time_days?: number | null
          long_copy?: string | null
          long_copy_fr?: string | null
          long_copy_he?: string | null
          longitude?: number | null
          markup_percent?: number | null
          max_party?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          min_party?: number | null
          not_includes?: Json | null
          not_includes_he?: Json | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          original_price?: number | null
          photos?: Json | null
          practical_info?: Json | null
          provider_id?: string | null
          region?: string | null
          region_fr?: string | null
          region_he?: string | null
          region_id?: string | null
          region_type?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          show_on_v3_only?: boolean
          skipper_included?: boolean | null
          slug: string
          status?: string
          subtitle?: string | null
          subtitle_fr?: string | null
          subtitle_he?: string | null
          supplier_boat_name?: string | null
          supplier_booking_url?: string | null
          supplier_contact?: string | null
          supplier_name?: string | null
          supplier_payment_method?: string | null
          supplier_price_adult?: number | null
          supplier_price_child?: number | null
          thumbnail_image?: string | null
          time_slots?: Json | null
          title?: string | null
          title_fr?: string | null
          title_he?: string | null
          updated_at?: string | null
          whitelisted_dates?: Json | null
        }
        Update: {
          meeting_point?: string | null
          meeting_point_fr?: string | null
          meeting_point_he?: string | null
          know_before_you_go?: string | null
          know_before_you_go_fr?: string | null
          know_before_you_go_he?: string | null
          day_contact_name?: string | null
          day_contact_phone?: string | null
          day_contact_language?: string | null
          contingency_note?: string | null
          contingency_note_fr?: string | null
          contingency_note_he?: string | null
          booking_channel?: string | null
          requires_entry_ticket?: boolean
          arrive_minutes_before?: number | null
          accessibility_info?: string | null
          accessibility_info_he?: string | null
          address?: string | null
          address_fr?: string | null
          address_he?: string | null
          availability_end_date?: string | null
          availability_mode?: string | null
          available_days?: Json | null
          base_price?: number | null
          base_price_child?: number | null
          base_price_type?: string | null
          blocked_dates?: Json | null
          cancellation_policy?: string | null
          cancellation_policy_fr?: string | null
          cancellation_policy_he?: string | null
          category_id?: string | null
          category_ids?: Json | null
          city?: string | null
          city_fr?: string | null
          city_he?: string | null
          created_at?: string | null
          crew_included?: boolean | null
          currency?: string | null
          departure_location?: string | null
          deposit_amount?: number | null
          deposit_type?: string
          display_order?: number | null
          duration?: string | null
          duration_fr?: string | null
          duration_he?: string | null
          featured_on_home?: boolean | null
          good_to_know?: Json | null
          good_to_know_he?: Json | null
          google_maps_link?: string | null
          has_child_price?: boolean | null
          has_rate_options?: boolean
          has_time_slots?: boolean | null
          hero_image?: string | null
          highlight_tags?: Json | null
          home_display_order?: number | null
          id?: string
          includes?: Json | null
          includes_he?: Json | null
          is_bookable?: boolean
          is_featured?: boolean
          latitude?: number | null
          lead_time_days?: number | null
          long_copy?: string | null
          long_copy_fr?: string | null
          long_copy_he?: string | null
          longitude?: number | null
          markup_percent?: number | null
          max_party?: number | null
          meta_description_en?: string | null
          meta_description_fr?: string | null
          meta_description_he?: string | null
          min_party?: number | null
          not_includes?: Json | null
          not_includes_he?: Json | null
          og_description_en?: string | null
          og_description_fr?: string | null
          og_description_he?: string | null
          og_image?: string | null
          og_title_en?: string | null
          og_title_fr?: string | null
          og_title_he?: string | null
          original_price?: number | null
          photos?: Json | null
          practical_info?: Json | null
          provider_id?: string | null
          region?: string | null
          region_fr?: string | null
          region_he?: string | null
          region_id?: string | null
          region_type?: string | null
          seo_title_en?: string | null
          seo_title_fr?: string | null
          seo_title_he?: string | null
          show_on_v3_only?: boolean
          skipper_included?: boolean | null
          slug?: string
          status?: string
          subtitle?: string | null
          subtitle_fr?: string | null
          subtitle_he?: string | null
          supplier_boat_name?: string | null
          supplier_booking_url?: string | null
          supplier_contact?: string | null
          supplier_name?: string | null
          supplier_payment_method?: string | null
          supplier_price_adult?: number | null
          supplier_price_child?: number | null
          thumbnail_image?: string | null
          time_slots?: Json | null
          title?: string | null
          title_fr?: string | null
          title_he?: string | null
          updated_at?: string | null
          whitelisted_dates?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "standalone_experiences_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "standalone_experiences_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "providers"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_extras: {
        Row: {
          created_at: string | null
          currency: string
          description: string | null
          experience_id: string
          id: string
          is_available: boolean
          price: number
          sort_order: number
          title: string
          title_fr: string | null
          title_he: string | null
        }
        Insert: {
          created_at?: string | null
          currency?: string
          description?: string | null
          experience_id: string
          id?: string
          is_available?: boolean
          price?: number
          sort_order?: number
          title: string
          title_fr?: string | null
          title_he?: string | null
        }
        Update: {
          created_at?: string | null
          currency?: string
          description?: string | null
          experience_id?: string
          id?: string
          is_available?: boolean
          price?: number
          sort_order?: number
          title?: string
          title_fr?: string | null
          title_he?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "standalone_extras_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      standalone_rate_options: {
        Row: {
          created_at: string | null
          experience_id: string
          id: string
          is_available: boolean
          label: string
          label_fr: string | null
          label_he: string | null
          price_adult: number
          price_child: number | null
          sort_order: number
          supplier_price_adult: number | null
          supplier_price_child: number | null
          time_slot: string | null
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          experience_id: string
          id?: string
          is_available?: boolean
          label: string
          label_fr?: string | null
          label_he?: string | null
          price_adult: number
          price_child?: number | null
          sort_order?: number
          supplier_price_adult?: number | null
          supplier_price_child?: number | null
          time_slot?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          experience_id?: string
          id?: string
          is_available?: boolean
          label?: string
          label_fr?: string | null
          label_he?: string | null
          price_adult?: number
          price_child?: number | null
          sort_order?: number
          supplier_price_adult?: number | null
          supplier_price_child?: number | null
          time_slot?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "standalone_rate_options_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
      swipe_categories: {
        Row: {
          created_at: string
          id: string
          nom: string
          nom_en: string | null
          nom_he: string | null
          ordre: number
        }
        Insert: {
          created_at?: string
          id?: string
          nom: string
          nom_en?: string | null
          nom_he?: string | null
          ordre?: number
        }
        Update: {
          created_at?: string
          id?: string
          nom?: string
          nom_en?: string | null
          nom_he?: string | null
          ordre?: number
        }
        Relationships: []
      }
      swipes: {
        Row: {
          coup_de_coeur: boolean
          created_at: string
          dossier_proposition_id: string
          id: string
          participant_id: string
          valeur: boolean
        }
        Insert: {
          coup_de_coeur?: boolean
          created_at?: string
          dossier_proposition_id: string
          id?: string
          participant_id: string
          valeur: boolean
        }
        Update: {
          coup_de_coeur?: boolean
          created_at?: string
          dossier_proposition_id?: string
          id?: string
          participant_id?: string
          valeur?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "swipes_dossier_proposition_id_fkey"
            columns: ["dossier_proposition_id"]
            isOneToOne: false
            referencedRelation: "dossier_propositions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "swipes_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          gdpr_consent_at: string | null
          interests: string[] | null
          locale: Database["public"]["Enums"]["locale"]
          loyalty_tier: string | null
          marketing_opt_in: boolean
          membership_progress: number
          onboarding_completed_at: string | null
          phone: string | null
          referral_source: string | null
          tos_accepted_at: string
          total_points: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          gdpr_consent_at?: string | null
          interests?: string[] | null
          locale?: Database["public"]["Enums"]["locale"]
          loyalty_tier?: string | null
          marketing_opt_in?: boolean
          membership_progress?: number
          onboarding_completed_at?: string | null
          phone?: string | null
          referral_source?: string | null
          tos_accepted_at?: string
          total_points?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          gdpr_consent_at?: string | null
          interests?: string[] | null
          locale?: Database["public"]["Enums"]["locale"]
          loyalty_tier?: string | null
          marketing_opt_in?: boolean
          membership_progress?: number
          onboarding_completed_at?: string | null
          phone?: string | null
          referral_source?: string | null
          tos_accepted_at?: string
          total_points?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          hotel_id: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          hotel_id?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          hotel_id?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wishlist: {
        Row: {
          created_at: string
          deleted_at: string | null
          experience_id: string
          experience_type: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          experience_id: string
          experience_type?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          experience_id?: string
          experience_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      reviews_public: {
        Row: {
          booking_id: string | null
          comment: string | null
          created_at: string | null
          customer_first_name: string | null
          customer_last_initial: string | null
          experience2_id: string | null
          id: string | null
          is_pinned: boolean | null
          lang: string | null
          moderation_status: string | null
          photo_url: string | null
          provider_id: string | null
          rating: number | null
          review_date: string | null
          scope: string | null
          staff_reply: string | null
          staff_reply_at: string | null
          standalone_experience_id: string | null
        }
        Relationships: []
      }
      bookings_safe: {
        Row: {
          checkin: string | null
          checkout: string | null
          created_at: string | null
          currency: string | null
          customer_id: string | null
          experience_id: string | null
          experience_price_subtotal: number | null
          extras_subtotal: number | null
          hotel_id: string | null
          id: string | null
          notes: string | null
          party_size: number | null
          room_price_subtotal: number | null
          selected_room_code: string | null
          selected_room_name: string | null
          selected_room_policy: string | null
          selected_room_rate: string | null
          status: Database["public"]["Enums"]["booking_status"] | null
          total_price: number | null
          updated_at: string | null
        }
        Insert: {
          checkin?: string | null
          checkout?: string | null
          created_at?: string | null
          currency?: string | null
          customer_id?: string | null
          experience_id?: string | null
          experience_price_subtotal?: number | null
          extras_subtotal?: number | null
          hotel_id?: string | null
          id?: string | null
          notes?: string | null
          party_size?: number | null
          room_price_subtotal?: number | null
          selected_room_code?: string | null
          selected_room_name?: string | null
          selected_room_policy?: string | null
          selected_room_rate?: string | null
          status?: Database["public"]["Enums"]["booking_status"] | null
          total_price?: number | null
          updated_at?: string | null
        }
        Update: {
          checkin?: string | null
          checkout?: string | null
          created_at?: string | null
          currency?: string | null
          customer_id?: string | null
          experience_id?: string | null
          experience_price_subtotal?: number | null
          extras_subtotal?: number | null
          hotel_id?: string | null
          id?: string | null
          notes?: string | null
          party_size?: number | null
          room_price_subtotal?: number | null
          selected_room_code?: string | null
          selected_room_name?: string | null
          selected_room_policy?: string | null
          selected_room_rate?: string | null
          status?: Database["public"]["Enums"]["booking_status"] | null
          total_price?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels"
            referencedColumns: ["id"]
          },
        ]
      }
      catalogue_overview: {
        Row: {
          address: string | null
          city: string | null
          commercial_status: string | null
          commission_pourcentage: number | null
          contact_email: string | null
          contact_instagram: string | null
          contact_name: string | null
          contact_phone: string | null
          contact_website: string | null
          content_sent: boolean | null
          content_sent_at: string | null
          created_at: string | null
          created_by: string | null
          display_address: string | null
          display_city: string | null
          display_image: string | null
          display_latitude: number | null
          display_longitude: number | null
          display_maps_link: string | null
          display_name: string | null
          display_region: string | null
          display_region_id: string | null
          experience_id: string | null
          first_thumbnail: string | null
          google_maps_link: string | null
          hotel_id: string | null
          id: string | null
          last_contact_date: string | null
          latitude: number | null
          lien_reservation: string | null
          links_count: number | null
          live_id: string | null
          live_kind: string | null
          live_latitude: number | null
          live_longitude: number | null
          live_slug: string | null
          live_status: string | null
          longitude: number | null
          mode_reservation: string | null
          name: string | null
          nature: string | null
          next_followup_date: string | null
          notes: string | null
          photo_url: string | null
          place_type: string | null
          prix_achat: number | null
          prix_client: number | null
          region: string | null
          site_category_ids: string[] | null
          source: string | null
          standalone_experience_id: string | null
          staymakom_category_ids: string[] | null
          tags: string[] | null
          updated_at: string | null
          video_done: boolean | null
          video_url: string | null
          visited: boolean | null
          visited_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "catalogue_items_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogue_items_hotel_id_fkey"
            columns: ["hotel_id"]
            isOneToOne: false
            referencedRelation: "hotels2"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "catalogue_items_standalone_experience_id_fkey"
            columns: ["standalone_experience_id"]
            isOneToOne: false
            referencedRelation: "standalone_experiences"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      catalogue_create_item: {
        Args: { p_item: Json; p_link?: Json }
        Returns: string
      }
      catalogue_normalize_url: { Args: { p_url: string }; Returns: string }
      dossier_voyage_envoyer_retours: {
        Args: { p_token: string }
        Returns: undefined
      }
      dossier_voyage_get_proposition_header_by_token: {
        Args: { p_token: string }
        Returns: {
          devise: string
          dossier_id: string
          langue: string
          nom_destinataire: string
          objectif: string
          prix_total_vente: number
          version_id: string
        }[]
      }
      dossier_voyage_get_proposition_lignes_by_token: {
        Args: { p_token: string }
        Returns: {
          casher: boolean
          description_sensorielle: string
          description_sensorielle_en: string
          description_sensorielle_he: string
          jour: number
          ligne_id: string
          nature: string
          nom_code: string
          nom_code_en: string
          nom_code_he: string
          secteur_libelle: string
          secteur_rayon_km: number
          texte_libre: string
          visuel_url: string
        }[]
      }
      dossier_voyage_resoudre_etape: {
        Args: { p_token: string }
        Returns: {
          dossier_id: string
          etape: string
          langue: string
          nom_destinataire: string
          objectif: string
        }[]
      }
      dossier_voyage_set_reaction: {
        Args: {
          p_commentaire: string
          p_ligne_id: string
          p_reaction: string
          p_token: string
        }
        Returns: undefined
      }
      find_or_create_lead_for_email: {
        Args: { p_email: string; p_name: string; p_phone: string }
        Returns: string
      }
      get_customers_with_emails: {
        Args: never
        Returns: {
          address_country: string
          created_at: string
          default_party_size: number
          first_name: string
          id: string
          last_name: string
          notes: string
          updated_at: string
          user_email: string
          user_id: string
        }[]
      }
      get_team_members_with_emails: {
        Args: never
        Returns: {
          account_created_at: string
          display_name: string
          user_email: string
          user_id: string
        }[]
      }
      get_user_hotel_id: { Args: { _user_id: string }; Returns: string }
      get_user_role: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"]
      }
      get_wishlist_users_with_emails: {
        Args: never
        Returns: {
          created_at: string
          display_name: string
          marketing_opt_in: boolean
          phone: string
          user_email: string
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_audit_event: {
        Args: {
          _action: string
          _entity_id: string
          _entity_type: string
          _metadata?: Json
        }
        Returns: undefined
      }
      swipe_cancel_swipe: {
        Args: {
          p_dossier_proposition_id: string
          p_participant_id: string
          p_token: string
        }
        Returns: undefined
      }
      swipe_get_deck_by_token: {
        Args: { p_token: string }
        Returns: {
          categorie_id: string
          categorie_nom: string
          categorie_nom_en: string
          categorie_nom_he: string
          categorie_ordre: number
          description: string
          description_en: string
          description_he: string
          dossier_proposition_id: string
          nom_hotel: string
          nom_hotel_en: string
          nom_hotel_he: string
          ordre: number
          photo_url: string
          prix_client: number
          titre: string
          titre_en: string
          titre_he: string
          ville: string
          ville_en: string
          ville_he: string
        }[]
      }
      swipe_get_dossier_by_token: {
        Args: { p_token: string }
        Returns: {
          afficher_prix: boolean
          dossier_id: string
          message_intro: string
          message_intro_en: string
          message_intro_he: string
          nom_client: string
          noms_participants: string[]
          ordre_categories: string[]
          statut: string
          trier_par_categorie: boolean
        }[]
      }
      swipe_get_or_create_participant: {
        Args: { p_prenom: string; p_token: string }
        Returns: string
      }
      swipe_get_participants_by_token: {
        Args: { p_token: string }
        Returns: {
          participant_id: string
          prenom: string
        }[]
      }
      swipe_set_coup_de_coeur: {
        Args: {
          p_dossier_proposition_id: string
          p_participant_id: string
          p_token: string
          p_valeur: boolean
        }
        Returns: undefined
      }
      swipe_upsert_swipe: {
        Args: {
          p_dossier_proposition_id: string
          p_participant_id: string
          p_token: string
          p_valeur: boolean
        }
        Returns: undefined
      }
      sync_catalogue_with_site: { Args: never; Returns: number }
      uuid_generate_v4: { Args: never; Returns: string }
      validate_gift_card: { Args: { p_code: string }; Returns: Json }
      validate_promo_code: {
        Args: { p_code: string; p_email: string }
        Returns: Json
      }
    }
    Enums: {
      addon_type:
        | "commission"
        | "per_night"
        | "tax"
        | "per_person_per_night"
        | "fixed"
        | "commission_room"
        | "commission_experience"
        | "commission_fixed"
        | "per_person"
      app_role: "admin" | "hotel_admin" | "customer"
      base_price_type: "fixed" | "per_person" | "per_booking"
      booking_extra_status: "pending" | "done" | "unavailable"
      booking_status:
        | "pending"
        | "hold"
        | "accepted"
        | "paid"
        | "confirmed"
        | "failed"
        | "cancelled"
      hotel_status: "draft" | "published" | "pending" | "archived"
      journal_category: "Stories" | "Places" | "Guides" | "People"
      locale: "en" | "he"
      pricing_type: "per_booking" | "per_person" | "per_night"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      addon_type: [
        "commission",
        "per_night",
        "tax",
        "per_person_per_night",
        "fixed",
        "commission_room",
        "commission_experience",
        "commission_fixed",
        "per_person",
      ],
      app_role: ["admin", "hotel_admin", "customer"],
      base_price_type: ["fixed", "per_person", "per_booking"],
      booking_extra_status: ["pending", "done", "unavailable"],
      booking_status: [
        "pending",
        "hold",
        "accepted",
        "paid",
        "confirmed",
        "failed",
        "cancelled",
      ],
      hotel_status: ["draft", "published", "pending", "archived"],
      journal_category: ["Stories", "Places", "Guides", "People"],
      locale: ["en", "he"],
      pricing_type: ["per_booking", "per_person", "per_night"],
    },
  },
} as const
