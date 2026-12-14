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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      attendance_logs: {
        Row: {
          checkin_method: string | null
          football_id: string
          id: string
          recorded_at: string
          session_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          synced_from_offline: boolean | null
        }
        ComputedFields: never
        Insert: {
          checkin_method?: string | null
          football_id: string
          id?: string
          recorded_at?: string
          session_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          synced_from_offline?: boolean | null
        }
        Update: {
          checkin_method?: string | null
          football_id?: string
          id?: string
          recorded_at?: string
          session_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          synced_from_offline?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_logs_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_logs_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          domain: string
          event_code: string
          id: string
          payload_diff: Json | null
          sha256_hash: string
          subject_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          domain: string
          event_code: string
          id?: string
          payload_diff?: Json | null
          sha256_hash: string
          subject_id?: string | null
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          domain?: string
          event_code?: string
          id?: string
          payload_diff?: Json | null
          sha256_hash?: string
          subject_id?: string | null
        }
        Relationships: []
      }
      bap_archives: {
        Row: {
          created_at: string
          id: string
          incidents_count: number
          letter_number: string
          match_id: string
          referee_id: string | null
          sha256_hash: string
          signed_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          incidents_count?: number
          letter_number: string
          match_id: string
          referee_id?: string | null
          sha256_hash: string
          signed_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          incidents_count?: number
          letter_number?: string
          match_id?: string
          referee_id?: string | null
          sha256_hash?: string
          signed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bap_archives_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_licenses: {
        Row: {
          asprov_id: string
          coach_user_id: string
          cpd_hours: number
          created_at: string
          id: string
          is_active: boolean
          kta_number: string
          license_level: Database["public"]["Enums"]["license_level"]
          qr_code_hash: string | null
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          asprov_id: string
          coach_user_id: string
          cpd_hours?: number
          created_at?: string
          id?: string
          is_active?: boolean
          kta_number: string
          license_level: Database["public"]["Enums"]["license_level"]
          qr_code_hash?: string | null
          valid_until: string
        }
        Update: {
          asprov_id?: string
          coach_user_id?: string
          cpd_hours?: number
          created_at?: string
          id?: string
          is_active?: boolean
          kta_number?: string
          license_level?: Database["public"]["Enums"]["license_level"]
          qr_code_hash?: string | null
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_licenses_asprov_id_fkey"
            columns: ["asprov_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_entry_documents: {
        Row: {
          content_type: string | null
          created_at: string
          document_type: string
          entry_id: string
          file_name: string | null
          id: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["verification_status"]
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          content_type?: string | null
          created_at?: string
          document_type: string
          entry_id: string
          file_name?: string | null
          id?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          storage_path: string
        }
        Update: {
          content_type?: string | null
          created_at?: string
          document_type?: string
          entry_id?: string
          file_name?: string | null
          id?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_entry_documents_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "competition_team_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_entry_players: {
        Row: {
          age_group_snapshot: string | null
          birth_date_snapshot: string | null
          created_at: string
          eligibility_notes: string | null
          eligibility_status: Database["public"]["Enums"]["competition_player_eligibility_status"]
          entry_id: string
          football_id: string
          id: string
          jersey_number: number | null
          position: string | null
          screened_at: string | null
          screened_by: string | null
        }
        ComputedFields: never
        Insert: {
          age_group_snapshot?: string | null
          birth_date_snapshot?: string | null
          created_at?: string
          eligibility_notes?: string | null
          eligibility_status?: Database["public"]["Enums"]["competition_player_eligibility_status"]
          entry_id: string
          football_id: string
          id?: string
          jersey_number?: number | null
          position?: string | null
          screened_at?: string | null
          screened_by?: string | null
        }
        Update: {
          age_group_snapshot?: string | null
          birth_date_snapshot?: string | null
          created_at?: string
          eligibility_notes?: string | null
          eligibility_status?: Database["public"]["Enums"]["competition_player_eligibility_status"]
          entry_id?: string
          football_id?: string
          id?: string
          jersey_number?: number | null
          position?: string | null
          screened_at?: string | null
          screened_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "competition_entry_players_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "competition_team_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_entry_players_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
        ]
      }
      competition_team_entries: {
        Row: {
          age_category: string
          competition_id: string
          created_at: string
          fee_amount: number
          id: string
          organization_id: string
          registration_number: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["competition_entry_status"]
          submitted_at: string | null
          submitted_by: string | null
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          age_category: string
          competition_id: string
          created_at?: string
          fee_amount?: number
          id?: string
          organization_id: string
          registration_number?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["competition_entry_status"]
          submitted_at?: string | null
          submitted_by?: string | null
          team_id: string
          updated_at?: string
        }
        Update: {
          age_category?: string
          competition_id?: string
          created_at?: string
          fee_amount?: number
          id?: string
          organization_id?: string
          registration_number?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["competition_entry_status"]
          submitted_at?: string | null
          submitted_by?: string | null
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "competition_team_entries_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_team_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "competition_team_entries_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      competitions: {
        Row: {
          age_category: string
          ball_size: string | null
          created_at: string
          end_date: string
          format: string | null
          half_duration_minutes: number | null
          id: string
          is_published: boolean
          name: string
          organizer_id: string
          primary_venue: string | null
          published_at: string | null
          registration_close_at: string | null
          registration_fee: number
          registration_open_at: string | null
          registration_status: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          sanction_p_ssi_number: string | null
          secondary_venue: string | null
          start_date: string
          status: string
          substitution_rule: string | null
          team_capacity: number | null
          version: number
        }
        ComputedFields: never
        Insert: {
          age_category: string
          ball_size?: string | null
          created_at?: string
          end_date: string
          format?: string | null
          half_duration_minutes?: number | null
          id?: string
          is_published?: boolean
          name: string
          organizer_id: string
          primary_venue?: string | null
          published_at?: string | null
          registration_close_at?: string | null
          registration_fee?: number
          registration_open_at?: string | null
          registration_status?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sanction_p_ssi_number?: string | null
          secondary_venue?: string | null
          start_date: string
          status?: string
          substitution_rule?: string | null
          team_capacity?: number | null
          version?: number
        }
        Update: {
          age_category?: string
          ball_size?: string | null
          created_at?: string
          end_date?: string
          format?: string | null
          half_duration_minutes?: number | null
          id?: string
          is_published?: boolean
          name?: string
          organizer_id?: string
          primary_venue?: string | null
          published_at?: string | null
          registration_close_at?: string | null
          registration_fee?: number
          registration_open_at?: string | null
          registration_status?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          sanction_p_ssi_number?: string | null
          secondary_venue?: string | null
          start_date?: string
          status?: string
          substitution_rule?: string | null
          team_capacity?: number | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "competitions_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_audit_trail: {
        Row: {
          action: string
          created_at: string
          evidence_hash: string
          guardianship_id: string
          id: string
          ip_address: unknown
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          evidence_hash: string
          guardianship_id: string
          id?: string
          ip_address?: unknown
          reason?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          evidence_hash?: string
          guardianship_id?: string
          id?: string
          ip_address?: unknown
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consent_audit_trail_guardianship_id_fkey"
            columns: ["guardianship_id"]
            isOneToOne: false
            referencedRelation: "guardianships"
            referencedColumns: ["id"]
          },
        ]
      }
      cpd_course_enrollments: {
        Row: {
          coach_user_id: string
          course_id: string
          created_at: string
          id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          coach_user_id: string
          course_id: string
          created_at?: string
          id?: string
          status?: string
        }
        Update: {
          coach_user_id?: string
          course_id?: string
          created_at?: string
          id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "cpd_course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "cpd_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      cpd_courses: {
        Row: {
          category: string
          cpd_hours: number
          created_at: string
          created_by: string | null
          date_end: string
          date_start: string
          enrolled_count: number
          format: string
          id: string
          price_idr: number
          quota: number
          status: string
          title: string
          updated_at: string
          venue: string
        }
        ComputedFields: never
        Insert: {
          category: string
          cpd_hours?: number
          created_at?: string
          created_by?: string | null
          date_end: string
          date_start: string
          enrolled_count?: number
          format?: string
          id?: string
          price_idr?: number
          quota?: number
          status?: string
          title: string
          updated_at?: string
          venue?: string
        }
        Update: {
          category?: string
          cpd_hours?: number
          created_at?: string
          created_by?: string | null
          date_end?: string
          date_start?: string
          enrolled_count?: number
          format?: string
          id?: string
          price_idr?: number
          quota?: number
          status?: string
          title?: string
          updated_at?: string
          venue?: string
        }
        Relationships: []
      }
      cpd_materials: {
        Row: {
          attachment_url: string | null
          category: string
          content_body: string
          course_id: string | null
          created_at: string
          created_by: string | null
          estimated_minutes: number
          id: string
          is_published: boolean
          module_code: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          attachment_url?: string | null
          category: string
          content_body: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          estimated_minutes?: number
          id?: string
          is_published?: boolean
          module_code: string
          summary: string
          title: string
        }
        Update: {
          attachment_url?: string | null
          category?: string
          content_body?: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          estimated_minutes?: number
          id?: string
          is_published?: boolean
          module_code?: string
          summary?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "cpd_materials_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "cpd_courses"
            referencedColumns: ["id"]
          },
        ]
      }
      cpd_questions: {
        Row: {
          correct_answer: number
          created_at: string
          created_by: string | null
          explanation: string
          id: string
          is_active: boolean
          module_code: string
          options: NonNullable<Json>
          points: number
          question: string
        }
        ComputedFields: never
        Insert: {
          correct_answer?: number
          created_at?: string
          created_by?: string | null
          explanation: string
          id?: string
          is_active?: boolean
          module_code: string
          options: NonNullable<Json>
          points?: number
          question: string
        }
        Update: {
          correct_answer?: number
          created_at?: string
          created_by?: string | null
          explanation?: string
          id?: string
          is_active?: boolean
          module_code?: string
          options?: NonNullable<Json>
          points?: number
          question?: string
        }
        Relationships: []
      }
      cpd_quiz_attempts: {
        Row: {
          certificate_number: string | null
          coach_user_id: string
          completed_at: string
          id: string
          module_code: string
          passed: boolean
          score: number
        }
        ComputedFields: never
        Insert: {
          certificate_number?: string | null
          coach_user_id: string
          completed_at?: string
          id?: string
          module_code: string
          passed: boolean
          score: number
        }
        Update: {
          certificate_number?: string | null
          coach_user_id?: string
          completed_at?: string
          id?: string
          module_code?: string
          passed?: boolean
          score?: number
        }
        Relationships: []
      }
      filanesia_assessments: {
        Row: {
          created_at: string
          evaluator_id: string
          fisik: number
          football_id: string
          growth_phv_status: string | null
          id: string
          mental: number
          notes: string | null
          quarter: string
          sosial: number
          taktik: number
          teknik: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          evaluator_id: string
          fisik: number
          football_id: string
          growth_phv_status?: string | null
          id?: string
          mental: number
          notes?: string | null
          quarter: string
          sosial: number
          taktik: number
          teknik: number
        }
        Update: {
          created_at?: string
          evaluator_id?: string
          fisik?: number
          football_id?: string
          growth_phv_status?: string | null
          id?: string
          mental?: number
          notes?: string | null
          quarter?: string
          sosial?: number
          taktik?: number
          teknik?: number
        }
        Relationships: [
          {
            foreignKeyName: "filanesia_assessments_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
        ]
      }
      football_ids: {
        Row: {
          bid_number: string
          birth_date: string
          birth_place: string
          created_at: string
          gender: string
          id: string
          nik_hash: string
          nisn: string | null
          preferred_foot: string | null
          primary_position: string | null
          status: Database["public"]["Enums"]["verification_status"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          bid_number: string
          birth_date: string
          birth_place: string
          created_at?: string
          gender?: string
          id?: string
          nik_hash: string
          nisn?: string | null
          preferred_foot?: string | null
          primary_position?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          user_id?: string | null
        }
        Update: {
          bid_number?: string
          birth_date?: string
          birth_place?: string
          created_at?: string
          gender?: string
          id?: string
          nik_hash?: string
          nisn?: string | null
          preferred_foot?: string | null
          primary_position?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
          user_id?: string | null
        }
        Relationships: []
      }
      guardianships: {
        Row: {
          consent_media: boolean
          consent_medical: boolean
          consent_safeguarding: boolean
          consent_signed_at: string | null
          created_at: string
          id: string
          parent_user_id: string
          player_id: string
          relation_type: string
          revoked_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          consent_media?: boolean
          consent_medical?: boolean
          consent_safeguarding?: boolean
          consent_signed_at?: string | null
          created_at?: string
          id?: string
          parent_user_id: string
          player_id: string
          relation_type: string
          revoked_at?: string | null
          status?: string
        }
        Update: {
          consent_media?: boolean
          consent_medical?: boolean
          consent_safeguarding?: boolean
          consent_signed_at?: string | null
          created_at?: string
          id?: string
          parent_user_id?: string
          player_id?: string
          relation_type?: string
          revoked_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "guardianships_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
        ]
      }
      insurance_policies: {
        Row: {
          athlete_football_id: string
          coverage_type: string
          created_at: string
          id: string
          policy_number: string
          premium_amount: number
          provider_name: string
          status: string
          valid_from: string
          valid_until: string
        }
        ComputedFields: never
        Insert: {
          athlete_football_id: string
          coverage_type: string
          created_at?: string
          id?: string
          policy_number: string
          premium_amount: number
          provider_name: string
          status?: string
          valid_from: string
          valid_until: string
        }
        Update: {
          athlete_football_id?: string
          coverage_type?: string
          created_at?: string
          id?: string
          policy_number?: string
          premium_amount?: number
          provider_name?: string
          status?: string
          valid_from?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "insurance_policies_athlete_football_id_fkey"
            columns: ["athlete_football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          amount: number
          category: Database["public"]["Enums"]["invoice_category"]
          created_at: string
          due_date: string
          id: string
          organization_id: string
          paid_at: string | null
          qris_code: string | null
          receipt_number: string | null
          status: Database["public"]["Enums"]["invoice_status"]
          title: string
          user_id: string
          va_number: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          category: Database["public"]["Enums"]["invoice_category"]
          created_at?: string
          due_date: string
          id?: string
          organization_id: string
          paid_at?: string | null
          qris_code?: string | null
          receipt_number?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          title: string
          user_id: string
          va_number?: string | null
        }
        Update: {
          amount?: number
          category?: Database["public"]["Enums"]["invoice_category"]
          created_at?: string
          due_date?: string
          id?: string
          organization_id?: string
          paid_at?: string | null
          qris_code?: string | null
          receipt_number?: string | null
          status?: Database["public"]["Enums"]["invoice_status"]
          title?: string
          user_id?: string
          va_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoices_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      match_incidents: {
        Row: {
          created_at: string
          id: string
          incident_type: string
          match_id: string
          minute: number
          notes: string | null
          player_id: string | null
          player_name: string | null
          sub_in_player_id: string | null
          team_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          incident_type: string
          match_id: string
          minute: number
          notes?: string | null
          player_id?: string | null
          player_name?: string | null
          sub_in_player_id?: string | null
          team_id: string
        }
        Update: {
          created_at?: string
          id?: string
          incident_type?: string
          match_id?: string
          minute?: number
          notes?: string | null
          player_id?: string | null
          player_name?: string | null
          sub_in_player_id?: string | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "match_incidents_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_incidents_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_incidents_sub_in_player_id_fkey"
            columns: ["sub_in_player_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "match_incidents_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          away_score: number | null
          away_team_id: string
          competition_id: string
          created_at: string
          home_score: number | null
          home_team_id: string
          id: string
          match_date: string
          status: string
          venue: string
          venue_latitude: number | null
          venue_longitude: number | null
        }
        ComputedFields: never
        Insert: {
          away_score?: number | null
          away_team_id: string
          competition_id: string
          created_at?: string
          home_score?: number | null
          home_team_id: string
          id?: string
          match_date: string
          status?: string
          venue: string
          venue_latitude?: number | null
          venue_longitude?: number | null
        }
        Update: {
          away_score?: number | null
          away_team_id?: string
          competition_id?: string
          created_at?: string
          home_score?: number | null
          home_team_id?: string
          id?: string
          match_date?: string
          status?: string
          venue?: string
          venue_latitude?: number | null
          venue_longitude?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_away_team_id_fkey"
            columns: ["away_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_home_team_id_fkey"
            columns: ["home_team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          organization_id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          organization_id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          accreditation_star: number | null
          address: string | null
          ahu_number: string | null
          asprov_affiliation_number: string | null
          city: string
          contact_phone: string | null
          created_at: string
          foundation_npwp: string | null
          homebase_address: string | null
          id: string
          is_verified: boolean
          legal_name: string
          legal_representative: string | null
          official_email: string | null
          org_type: string
          popular_name: string | null
          province: string
          safeguarding_pact: boolean
          slug: string
        }
        ComputedFields: never
        Insert: {
          accreditation_star?: number | null
          address?: string | null
          ahu_number?: string | null
          asprov_affiliation_number?: string | null
          city: string
          contact_phone?: string | null
          created_at?: string
          foundation_npwp?: string | null
          homebase_address?: string | null
          id?: string
          is_verified?: boolean
          legal_name: string
          legal_representative?: string | null
          official_email?: string | null
          org_type: string
          popular_name?: string | null
          province: string
          safeguarding_pact?: boolean
          slug: string
        }
        Update: {
          accreditation_star?: number | null
          address?: string | null
          ahu_number?: string | null
          asprov_affiliation_number?: string | null
          city?: string
          contact_phone?: string | null
          created_at?: string
          foundation_npwp?: string | null
          homebase_address?: string | null
          id?: string
          is_verified?: boolean
          legal_name?: string
          legal_representative?: string | null
          official_email?: string | null
          org_type?: string
          popular_name?: string | null
          province?: string
          safeguarding_pact?: boolean
          slug?: string
        }
        Relationships: []
      }
      player_achievements: {
        Row: {
          achieved_at: string | null
          achievement_type: string
          competition_id: string | null
          created_at: string
          evidence_path: string | null
          football_id: string
          id: string
          organization_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          achieved_at?: string | null
          achievement_type: string
          competition_id?: string | null
          created_at?: string
          evidence_path?: string | null
          football_id: string
          id?: string
          organization_id?: string | null
          title: string
        }
        Update: {
          achieved_at?: string | null
          achievement_type?: string
          competition_id?: string | null
          created_at?: string
          evidence_path?: string | null
          football_id?: string
          id?: string
          organization_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_achievements_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_achievements_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_achievements_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      player_contracts: {
        Row: {
          contract_type: string
          created_at: string
          end_date: string | null
          evidence_path: string | null
          football_id: string
          id: string
          organization_id: string
          start_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contract_type: string
          created_at?: string
          end_date?: string | null
          evidence_path?: string | null
          football_id: string
          id?: string
          organization_id: string
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          contract_type?: string
          created_at?: string
          end_date?: string | null
          evidence_path?: string | null
          football_id?: string
          id?: string
          organization_id?: string
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_contracts_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_contracts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      player_loans: {
        Row: {
          borrowing_organization_id: string
          competition_id: string | null
          created_at: string
          end_date: string
          football_id: string
          id: string
          lending_organization_id: string
          loan_agreement_doc_path: string | null
          loan_type: string
          notes: string | null
          recall_clause_allowed: boolean
          recall_reason: string | null
          recalled_at: string | null
          start_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          borrowing_organization_id: string
          competition_id?: string | null
          created_at?: string
          end_date: string
          football_id: string
          id?: string
          lending_organization_id: string
          loan_agreement_doc_path?: string | null
          loan_type?: string
          notes?: string | null
          recall_clause_allowed?: boolean
          recall_reason?: string | null
          recalled_at?: string | null
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          borrowing_organization_id?: string
          competition_id?: string | null
          created_at?: string
          end_date?: string
          football_id?: string
          id?: string
          lending_organization_id?: string
          loan_agreement_doc_path?: string | null
          loan_type?: string
          notes?: string | null
          recall_clause_allowed?: boolean
          recall_reason?: string | null
          recalled_at?: string | null
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_loans_borrowing_organization_id_fkey"
            columns: ["borrowing_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_loans_competition_id_fkey"
            columns: ["competition_id"]
            isOneToOne: false
            referencedRelation: "competitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_loans_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_loans_lending_organization_id_fkey"
            columns: ["lending_organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      player_match_stats: {
        Row: {
          assists: number
          created_at: string
          football_id: string
          goals: number
          id: string
          match_id: string
          minutes_played: number
          red_cards: number
          team_id: string
          updated_at: string
          yellow_cards: number
        }
        ComputedFields: never
        Insert: {
          assists?: number
          created_at?: string
          football_id: string
          goals?: number
          id?: string
          match_id: string
          minutes_played?: number
          red_cards?: number
          team_id: string
          updated_at?: string
          yellow_cards?: number
        }
        Update: {
          assists?: number
          created_at?: string
          football_id?: string
          goals?: number
          id?: string
          match_id?: string
          minutes_played?: number
          red_cards?: number
          team_id?: string
          updated_at?: string
          yellow_cards?: number
        }
        Relationships: [
          {
            foreignKeyName: "player_match_stats_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_match_stats_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_match_stats_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          city: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          province: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          province?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          province?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referee_appointments: {
        Row: {
          checked_in_accuracy_m: number | null
          checked_in_at: string | null
          checked_in_latitude: number | null
          checked_in_longitude: number | null
          created_at: string
          decline_reason: string | null
          id: string
          letter_number: string
          match_id: string
          referee_user_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          checked_in_accuracy_m?: number | null
          checked_in_at?: string | null
          checked_in_latitude?: number | null
          checked_in_longitude?: number | null
          created_at?: string
          decline_reason?: string | null
          id?: string
          letter_number: string
          match_id: string
          referee_user_id?: string | null
          status?: string
        }
        Update: {
          checked_in_accuracy_m?: number | null
          checked_in_at?: string | null
          checked_in_latitude?: number | null
          checked_in_longitude?: number | null
          created_at?: string
          decline_reason?: string | null
          id?: string
          letter_number?: string
          match_id?: string
          referee_user_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referee_appointments_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      rosters: {
        Row: {
          created_at: string
          football_id: string
          id: string
          is_active: boolean
          jersey_number: number | null
          loan_id: string | null
          position: string | null
          roster_status: string
          team_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          football_id: string
          id?: string
          is_active?: boolean
          jersey_number?: number | null
          loan_id?: string | null
          position?: string | null
          roster_status?: string
          team_id: string
        }
        Update: {
          created_at?: string
          football_id?: string
          id?: string
          is_active?: boolean
          jersey_number?: number | null
          loan_id?: string | null
          position?: string | null
          roster_status?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rosters_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rosters_loan_id_fkey"
            columns: ["loan_id"]
            isOneToOne: false
            referencedRelation: "player_loans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rosters_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      safeguarding_reports: {
        Row: {
          created_at: string
          description: string
          evidence_urls: string[]
          id: string
          incident_category: string
          is_anonymous: boolean
          reporter_user_id: string | null
          status: Database["public"]["Enums"]["report_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          evidence_urls?: string[]
          id?: string
          incident_category: string
          is_anonymous?: boolean
          reporter_user_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Update: {
          created_at?: string
          description?: string
          evidence_urls?: string[]
          id?: string
          incident_category?: string
          is_anonymous?: boolean
          reporter_user_id?: string | null
          status?: Database["public"]["Enums"]["report_status"]
        }
        Relationships: []
      }
      scout_notes: {
        Row: {
          athlete_football_id: string
          created_at: string
          id: string
          note: string
          observation_id: string | null
          scout_user_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          athlete_football_id: string
          created_at?: string
          id?: string
          note: string
          observation_id?: string | null
          scout_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          athlete_football_id?: string
          created_at?: string
          id?: string
          note?: string
          observation_id?: string | null
          scout_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scout_notes_athlete_football_id_fkey"
            columns: ["athlete_football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scout_notes_observation_id_fkey"
            columns: ["observation_id"]
            isOneToOne: false
            referencedRelation: "scout_observations"
            referencedColumns: ["id"]
          },
        ]
      }
      scout_observations: {
        Row: {
          athlete_football_id: string
          created_at: string
          id: string
          match_id: string | null
          minutes_observed: number
          observed_at: string
          pillars: NonNullable<Json>
          recommendation: string | null
          scout_user_id: string
          status: Database["public"]["Enums"]["observation_status"]
          strengths: string | null
          weaknesses: string | null
        }
        ComputedFields: never
        Insert: {
          athlete_football_id: string
          created_at?: string
          id?: string
          match_id?: string | null
          minutes_observed: number
          observed_at: string
          pillars?: NonNullable<Json>
          recommendation?: string | null
          scout_user_id: string
          status?: Database["public"]["Enums"]["observation_status"]
          strengths?: string | null
          weaknesses?: string | null
        }
        Update: {
          athlete_football_id?: string
          created_at?: string
          id?: string
          match_id?: string | null
          minutes_observed?: number
          observed_at?: string
          pillars?: NonNullable<Json>
          recommendation?: string | null
          scout_user_id?: string
          status?: Database["public"]["Enums"]["observation_status"]
          strengths?: string | null
          weaknesses?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scout_observations_athlete_football_id_fkey"
            columns: ["athlete_football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scout_observations_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      ssb_curriculums: {
        Row: {
          accreditation_level: string
          age_category: string
          approved_by_asprov: boolean
          created_at: string
          document_summary: string | null
          duration_weeks: number
          id: string
          organization_id: string
          phases_json: Json | null
          title: string
        }
        ComputedFields: never
        Insert: {
          accreditation_level: string
          age_category: string
          approved_by_asprov?: boolean
          created_at?: string
          document_summary?: string | null
          duration_weeks: number
          id?: string
          organization_id: string
          phases_json?: Json | null
          title: string
        }
        Update: {
          accreditation_level?: string
          age_category?: string
          approved_by_asprov?: boolean
          created_at?: string
          document_summary?: string | null
          duration_weeks?: number
          id?: string
          organization_id?: string
          phases_json?: Json | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "ssb_curriculums_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          age_category: string
          created_at: string
          head_coach_id: string | null
          id: string
          name: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          age_category: string
          created_at?: string
          head_coach_id?: string | null
          id?: string
          name: string
          organization_id: string
        }
        Update: {
          age_category?: string
          created_at?: string
          head_coach_id?: string | null
          id?: string
          name?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      training_sessions: {
        Row: {
          coach_id: string
          created_at: string
          duration_minutes: number
          id: string
          phases_json: Json | null
          rpe_load: number | null
          session_date: string
          start_time: string
          team_id: string
          title: string
          venue: string
        }
        ComputedFields: never
        Insert: {
          coach_id: string
          created_at?: string
          duration_minutes?: number
          id?: string
          phases_json?: Json | null
          rpe_load?: number | null
          session_date: string
          start_time: string
          team_id: string
          title: string
          venue: string
        }
        Update: {
          coach_id?: string
          created_at?: string
          duration_minutes?: number
          id?: string
          phases_json?: Json | null
          rpe_load?: number | null
          session_date?: string
          start_time?: string
          team_id?: string
          title?: string
          venue?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_sessions_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_requests: {
        Row: {
          created_at: string
          documents: NonNullable<Json>
          football_id: string | null
          id: string
          organization_id: string
          request_payload: NonNullable<Json>
          request_type: string
          requested_by: string
          review_notes: string | null
          reviewed_at: string | null
          reviewer_role: Database["public"]["Enums"]["app_role"] | null
          reviewer_user_id: string | null
          status: Database["public"]["Enums"]["verification_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          documents: NonNullable<Json>
          football_id?: string | null
          id: string
          organization_id: string
          request_payload: NonNullable<Json>
          request_type: string
          requested_by: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewer_role?: Database["public"]["Enums"]["app_role"] | null
          reviewer_user_id?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
        }
        Update: {
          created_at?: string
          documents?: NonNullable<Json>
          football_id?: string | null
          id?: string
          organization_id?: string
          request_payload?: NonNullable<Json>
          request_type?: string
          requested_by?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewer_role?: Database["public"]["Enums"]["app_role"] | null
          reviewer_user_id?: string | null
          status?: Database["public"]["Enums"]["verification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "verification_requests_football_id_fkey"
            columns: ["football_id"]
            isOneToOne: false
            referencedRelation: "football_ids"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_requests_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      approve_player_loan: { Args: { p_loan_id: string }; Returns: Json }
      assign_player_to_team_roster: {
        Args: {
          _bid_number: string
          _jersey_number: number
          _position: string
          _team_id: string
        }
        Returns: Json
      }
      batch_sync_field_attendance: { Args: { payload: Json }; Returns: Json }
      check_in_referee_appointment: {
        Args: {
          p_accuracy_m: number
          p_appointment_id: string
          p_latitude: number
          p_longitude: number
        }
        Returns: Json
      }
      complete_player_loan: { Args: { p_loan_id: string }; Returns: Json }
      create_competition: {
        Args: {
          _age_category: string
          _ball_size: string
          _end_date: string
          _format: string
          _half_duration_minutes: number
          _name: string
          _primary_venue: string
          _registration_close_at: string
          _registration_fee: number
          _registration_open_at: string
          _secondary_venue: string
          _start_date: string
          _substitution_rule: string
          _team_capacity: number
        }
        Returns: Json
      }
      create_organization_team: {
        Args: { _age_category: string; _team_name: string }
        Returns: Json
      }
      decide_ssb_verification_request: {
        Args: {
          _decision: string
          _notes: string
          _request_id: string
          _sha256_hash: string
        }
        Returns: Json
      }
      get_global_players_directory: {
        Args: {
          _affiliation_filter?: string
          _age_group_filter?: string
          _limit?: number
          _offset?: number
          _search?: string
          _status_filter?: string
        }
        Returns: {
          avatar_url: string
          bid_number: string
          birth_date: string
          birth_place: string
          calculated_age: number
          calculated_ku: string
          current_organization_name: string
          current_team_id: string
          current_team_name: string
          dominant_foot: string
          football_id_id: string
          full_name: string
          is_independent: boolean
          jersey_number: number
          pending_documents_count: number
          player_position: string
          total_count: number
          verification_status: string
        }[]
      }
      get_public_competitions: {
        Args: Record<PropertyKey, never>
        Returns: {
          age_category: string
          end_date: string
          id: string
          name: string
          organizer_name: string
          start_date: string
          status: string
          teams: number
        }[]
      }
      has_role:
        | {
            Args: { _role: Database["public"]["Enums"]["app_role"] }
            Returns: boolean
          }
        | {
            Args: {
              _role: Database["public"]["Enums"]["app_role"]
              _user_id: string
            }
            Returns: boolean
          }
      link_independent_player_to_ssb: {
        Args: {
          _bid_number: string
          _jersey_number: number
          _position?: string
          _team_id: string
        }
        Returns: Json
      }
      recall_player_loan: {
        Args: { p_loan_id: string; p_reason: string }
        Returns: Json
      }
      record_match_incident: {
        Args: {
          p_incident_type: string
          p_match_id: string
          p_minute: number
          p_notes: string
          p_player_name: string
          p_team_id: string
        }
        Returns: Json
      }
      register_academy_organization: {
        Args: {
          _address: string
          _age_categories: string[]
          _city: string
          _legal_name: string
          _province: string
          _safeguarding_pact: boolean
        }
        Returns: Json
      }
      reject_player_loan: {
        Args: { p_loan_id: string; p_reason: string }
        Returns: Json
      }
      review_competition: {
        Args: { p_competition_id: string; p_decision: string; p_notes?: string }
        Returns: Json
      }
      review_competition_entry: {
        Args: { _decision: string; _entry_id: string; _notes?: string }
        Returns: Json
      }
      submit_academy_competition_entry: {
        Args: { _competition_id: string; _team_id: string }
        Returns: Json
      }
      submit_guardian_consent: {
        Args: {
          p_guardian_name: string
          p_guardianship_id: string
          p_media: boolean
          p_medical: boolean
          p_safeguarding: boolean
          p_title: string
        }
        Returns: Json
      }
      submit_own_attendance: {
        Args: {
          p_football_id: string
          p_offline?: boolean
          p_session_id: string
          p_status: Database["public"]["Enums"]["attendance_status"]
        }
        Returns: string
      }
      submit_player_loan: {
        Args: {
          p_allow_recall?: boolean
          p_borrowing_organization_id: string
          p_competition_id?: string
          p_end_date: string
          p_loan_type: string
          p_notes?: string
          p_reason?: string
          p_roster_id: string
          p_sha256_hash?: string
          p_start_date: string
        }
        Returns: Json
      }
      submit_player_loan_guardian_consent: {
        Args: { p_loan_id: string; p_reason?: string }
        Returns: Json
      }
      submit_ssb_legal_verification: {
        Args: {
          _documents: Json
          _payload: Json
          _request_id: string
          _sha256_hash: string
        }
        Returns: string
      }
      submit_ssb_player_registration: {
        Args: {
          _documents: Json
          _nik_hash: string
          _payload: Json
          _request_id: string
          _sha256_hash: string
          _team_id: string
        }
        Returns: Json
      }
      verify_public_football_id: {
        Args: { p_bid_number: string }
        Returns: {
          bid_number: string
          status: Database["public"]["Enums"]["verification_status"]
        }[]
      }
      withdraw_competition_entry: { Args: { _entry_id: string }; Returns: Json }
    }
    Enums: {
      app_role:
        | "player"
        | "parent"
        | "coach"
        | "academy"
        | "competition"
        | "apssi"
        | "pssi"
        | "referee"
        | "scout"
        | "club"
        | "admin"
      attendance_status: "hadir" | "izin" | "sakit" | "absen"
      competition_entry_status:
        | "draft"
        | "submitted"
        | "revision"
        | "approved"
        | "rejected"
        | "withdrawn"
      competition_player_eligibility_status:
        | "pending"
        | "eligible"
        | "ineligible"
      invoice_category: "iuran" | "kta" | "lisensi" | "kompetisi"
      invoice_status: "unpaid" | "paid" | "overdue" | "cancelled"
      license_level: "D" | "C" | "B" | "A" | "Pro"
      observation_status: "draft" | "finalized"
      report_status: "submitted" | "under_review" | "resolved"
      verification_status:
        | "draft"
        | "pending"
        | "verified"
        | "revision"
        | "rejected"
        | "expired"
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
      app_role: [
        "player",
        "parent",
        "coach",
        "academy",
        "competition",
        "apssi",
        "pssi",
        "referee",
        "scout",
        "club",
        "admin",
      ],
      attendance_status: ["hadir", "izin", "sakit", "absen"],
      competition_entry_status: [
        "draft",
        "submitted",
        "revision",
        "approved",
        "rejected",
        "withdrawn",
      ],
      competition_player_eligibility_status: [
        "pending",
        "eligible",
        "ineligible",
      ],
      invoice_category: ["iuran", "kta", "lisensi", "kompetisi"],
      invoice_status: ["unpaid", "paid", "overdue", "cancelled"],
      license_level: ["D", "C", "B", "A", "Pro"],
      observation_status: ["draft", "finalized"],
      report_status: ["submitted", "under_review", "resolved"],
      verification_status: [
        "draft",
        "pending",
        "verified",
        "revision",
        "rejected",
        "expired",
      ],
    },
  },
} as const
