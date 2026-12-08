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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      admin_activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
        }
        Relationships: []
      }
      admin_login_challenges: {
        Row: {
          attempts: number
          auth_token_hash: string
          code_digest: string
          consumed: boolean
          created_at: string
          expires_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          auth_token_hash: string
          code_digest: string
          consumed?: boolean
          created_at?: string
          expires_at: string
          id: string
          user_id: string
        }
        Update: {
          attempts?: number
          auth_token_hash?: string
          code_digest?: string
          consumed?: boolean
          created_at?: string
          expires_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_verified_sessions: {
        Row: {
          expires_at: string
          session_id: string
          user_id: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          session_id: string
          user_id: string
          verified_at?: string
        }
        Update: {
          expires_at?: string
          session_id?: string
          user_id?: string
          verified_at?: string
        }
        Relationships: []
      }
      application_status_history: {
        Row: {
          application_id: string
          candidate_visible_note: string | null
          changed_by: string | null
          created_at: string
          id: string
          internal_note: string | null
          new_status: Database["public"]["Enums"]["application_status"]
          previous_status:
            | Database["public"]["Enums"]["application_status"]
            | null
        }
        ComputedFields: never
        Insert: {
          application_id: string
          candidate_visible_note?: string | null
          changed_by?: string | null
          created_at?: string
          id?: string
          internal_note?: string | null
          new_status: Database["public"]["Enums"]["application_status"]
          previous_status?:
            | Database["public"]["Enums"]["application_status"]
            | null
        }
        Update: {
          application_id?: string
          candidate_visible_note?: string | null
          changed_by?: string | null
          created_at?: string
          id?: string
          internal_note?: string | null
          new_status?: Database["public"]["Enums"]["application_status"]
          previous_status?:
            | Database["public"]["Enums"]["application_status"]
            | null
        }
        Relationships: [
          {
            foreignKeyName: "application_status_history_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      applications: {
        Row: {
          application_code: string
          applied_at: string
          assigned_recruiter_id: string | null
          candidate_id: string
          cover_note: string | null
          current_status: Database["public"]["Enums"]["application_status"]
          id: string
          internal_notes: string | null
          job_id: string
          resume_path: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          application_code: string
          applied_at?: string
          assigned_recruiter_id?: string | null
          candidate_id: string
          cover_note?: string | null
          current_status?: Database["public"]["Enums"]["application_status"]
          id?: string
          internal_notes?: string | null
          job_id: string
          resume_path?: string | null
          updated_at?: string
        }
        Update: {
          application_code?: string
          applied_at?: string
          assigned_recruiter_id?: string | null
          candidate_id?: string
          cover_note?: string | null
          current_status?: Database["public"]["Enums"]["application_status"]
          id?: string
          internal_notes?: string | null
          job_id?: string
          resume_path?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "applications_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      crm_companies: {
        Row: {
          address: string
          commission_basis: string
          commission_percent: number | null
          contact_name: string
          created_at: string
          email: string
          id: string
          industry: string
          name: string
          notes: string
          phone: string
          terms: string
          updated_at: string
          vacancies: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          commission_basis?: string
          commission_percent?: number | null
          contact_name?: string
          created_at?: string
          email?: string
          id?: string
          industry?: string
          name: string
          notes?: string
          phone?: string
          terms?: string
          updated_at?: string
          vacancies?: string
        }
        Update: {
          address?: string
          commission_basis?: string
          commission_percent?: number | null
          contact_name?: string
          created_at?: string
          email?: string
          id?: string
          industry?: string
          name?: string
          notes?: string
          phone?: string
          terms?: string
          updated_at?: string
          vacancies?: string
        }
        Relationships: []
      }
      desk_activity: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          label: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          label?: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          label?: string
        }
        Relationships: []
      }
      desk_calls: {
        Row: {
          called_at: string
          candidate_id: string
          company: string
          created_at: string
          discussion: string
          expectations: string
          followup_at: string | null
          id: string
          interest: string
          outcome: string
          remarks: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          called_at: string
          candidate_id: string
          company?: string
          created_at?: string
          discussion?: string
          expectations?: string
          followup_at?: string | null
          id?: string
          interest: string
          outcome: string
          remarks?: string
          subject: string
        }
        Update: {
          called_at?: string
          candidate_id?: string
          company?: string
          created_at?: string
          discussion?: string
          expectations?: string
          followup_at?: string | null
          id?: string
          interest?: string
          outcome?: string
          remarks?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "desk_calls_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "desk_candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      desk_candidates: {
        Row: {
          arrived_on: string | null
          college: string
          company: string
          created_at: string
          designation: string
          desired_job: string
          education: string
          email: string
          email_key: string
          experience_years: number | null
          extracted_text: string
          file_hash: string
          full_name: string
          id: string
          interview_on: string | null
          keywords: string
          location: string
          notes: string
          offer_name: string
          offer_path: string
          partner_id: string | null
          phone: string
          phone_key: string
          placed_on: string | null
          placement_company: string
          preferred_location: string
          processing_status: string
          recruitment_status: string
          resume_name: string
          resume_path: string
          salary_package: string
          search_vector: unknown
          skills: string
          source: string
          specialization: string
          summary: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          arrived_on?: string | null
          college?: string
          company?: string
          created_at?: string
          designation?: string
          desired_job?: string
          education?: string
          email?: string
          email_key?: string
          experience_years?: number | null
          extracted_text?: string
          file_hash?: string
          full_name?: string
          id?: string
          interview_on?: string | null
          keywords?: string
          location?: string
          notes?: string
          offer_name?: string
          offer_path?: string
          partner_id?: string | null
          phone?: string
          phone_key?: string
          placed_on?: string | null
          placement_company?: string
          preferred_location?: string
          processing_status?: string
          recruitment_status?: string
          resume_name?: string
          resume_path?: string
          salary_package?: string
          search_vector?: never
          skills?: string
          source?: string
          specialization?: string
          summary?: string
          updated_at?: string
        }
        Update: {
          arrived_on?: string | null
          college?: string
          company?: string
          created_at?: string
          designation?: string
          desired_job?: string
          education?: string
          email?: string
          email_key?: string
          experience_years?: number | null
          extracted_text?: string
          file_hash?: string
          full_name?: string
          id?: string
          interview_on?: string | null
          keywords?: string
          location?: string
          notes?: string
          offer_name?: string
          offer_path?: string
          partner_id?: string | null
          phone?: string
          phone_key?: string
          placed_on?: string | null
          placement_company?: string
          preferred_location?: string
          processing_status?: string
          recruitment_status?: string
          resume_name?: string
          resume_path?: string
          salary_package?: string
          search_vector?: never
          skills?: string
          source?: string
          specialization?: string
          summary?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "desk_candidates_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "crm_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      desk_items: {
        Row: {
          call_id: string | null
          candidate_id: string | null
          created_at: string
          deadline: string | null
          description: string
          id: string
          kind: string
          notes: string
          priority: string
          reminder_at: string | null
          scheduled_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          call_id?: string | null
          candidate_id?: string | null
          created_at?: string
          deadline?: string | null
          description?: string
          id?: string
          kind: string
          notes?: string
          priority?: string
          reminder_at?: string | null
          scheduled_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          call_id?: string | null
          candidate_id?: string | null
          created_at?: string
          deadline?: string | null
          description?: string
          id?: string
          kind?: string
          notes?: string
          priority?: string
          reminder_at?: string | null
          scheduled_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "desk_items_call_id_fkey"
            columns: ["call_id"]
            isOneToOne: true
            referencedRelation: "desk_calls"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "desk_items_candidate_id_fkey"
            columns: ["candidate_id"]
            isOneToOne: false
            referencedRelation: "desk_candidates"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_access: {
        Row: {
          active: boolean
          created_at: string
          created_by: string
          designation: string
          email: string
          full_name: string
          joining_date: string
          must_change_password: boolean
          notes: string | null
          phone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by: string
          designation: string
          email: string
          full_name: string
          joining_date?: string
          must_change_password?: boolean
          notes?: string | null
          phone: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string
          designation?: string
          email?: string
          full_name?: string
          joining_date?: string
          must_change_password?: boolean
          notes?: string | null
          phone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      interviews: {
        Row: {
          application_id: string
          created_at: string
          id: string
          interview_date: string | null
          interview_time: string | null
          interviewer: string | null
          location_or_link: string | null
          mode: string | null
          notes: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          created_at?: string
          id?: string
          interview_date?: string | null
          interview_time?: string | null
          interviewer?: string | null
          location_or_link?: string | null
          mode?: string | null
          notes?: string | null
          status?: string
        }
        Update: {
          application_id?: string
          created_at?: string
          id?: string
          interview_date?: string | null
          interview_time?: string | null
          interviewer?: string | null
          location_or_link?: string | null
          mode?: string | null
          notes?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "interviews_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      jobs: {
        Row: {
          accepting_applications: boolean
          additional_info: string | null
          benefits: string | null
          category_id: string | null
          city: string | null
          client_name: string | null
          country: string | null
          created_at: string
          created_by: string | null
          deadline: string | null
          department: string | null
          description: string
          education: string | null
          employment_type: Database["public"]["Enums"]["employment_type"]
          id: string
          instagram_posted: boolean
          instagram_url: string | null
          internal_notes: string | null
          is_featured: boolean
          is_public: boolean
          job_code: string
          max_experience: number | null
          min_experience: number
          openings: number
          poster_path: string | null
          qualifications: string | null
          responsibilities: string | null
          salary_max: number | null
          salary_min: number | null
          salary_visible: boolean
          skills: string[]
          slug: string
          social_caption: string | null
          state: string | null
          status: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accepting_applications?: boolean
          additional_info?: string | null
          benefits?: string | null
          category_id?: string | null
          city?: string | null
          client_name?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          department?: string | null
          description?: string
          education?: string | null
          employment_type?: Database["public"]["Enums"]["employment_type"]
          id?: string
          instagram_posted?: boolean
          instagram_url?: string | null
          internal_notes?: string | null
          is_featured?: boolean
          is_public?: boolean
          job_code: string
          max_experience?: number | null
          min_experience?: number
          openings?: number
          poster_path?: string | null
          qualifications?: string | null
          responsibilities?: string | null
          salary_max?: number | null
          salary_min?: number | null
          salary_visible?: boolean
          skills?: string[]
          slug: string
          social_caption?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title: string
          updated_at?: string
        }
        Update: {
          accepting_applications?: boolean
          additional_info?: string | null
          benefits?: string | null
          category_id?: string | null
          city?: string | null
          client_name?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          department?: string | null
          description?: string
          education?: string | null
          employment_type?: Database["public"]["Enums"]["employment_type"]
          id?: string
          instagram_posted?: boolean
          instagram_url?: string | null
          internal_notes?: string | null
          is_featured?: boolean
          is_public?: boolean
          job_code?: string
          max_experience?: number | null
          min_experience?: number
          openings?: number
          poster_path?: string | null
          qualifications?: string | null
          responsibilities?: string | null
          salary_max?: number | null
          salary_min?: number | null
          salary_visible?: boolean
          skills?: string[]
          slug?: string
          social_caption?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jobs_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_logs: {
        Row: {
          application_id: string
          candidate_id: string
          created_at: string
          delivery_status: string
          email: string
          error_message: string | null
          id: string
          new_status: Database["public"]["Enums"]["application_status"] | null
          notification_type: string
          previous_status:
            | Database["public"]["Enums"]["application_status"]
            | null
          sent_at: string | null
          status_history_id: string | null
        }
        ComputedFields: never
        Insert: {
          application_id: string
          candidate_id: string
          created_at?: string
          delivery_status?: string
          email: string
          error_message?: string | null
          id?: string
          new_status?: Database["public"]["Enums"]["application_status"] | null
          notification_type: string
          previous_status?:
            | Database["public"]["Enums"]["application_status"]
            | null
          sent_at?: string | null
          status_history_id?: string | null
        }
        Update: {
          application_id?: string
          candidate_id?: string
          created_at?: string
          delivery_status?: string
          email?: string
          error_message?: string | null
          id?: string
          new_status?: Database["public"]["Enums"]["application_status"] | null
          notification_type?: string
          previous_status?:
            | Database["public"]["Enums"]["application_status"]
            | null
          sent_at?: string | null
          status_history_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_logs_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_logs_status_history_id_fkey"
            columns: ["status_history_id"]
            isOneToOne: false
            referencedRelation: "application_status_history"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          link: string | null
          read: boolean
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title: string
          type?: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          link?: string | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          application_id: string
          candidate_visible: boolean
          created_at: string
          id: string
          internal_note: string | null
          payment_date: string | null
          payment_method: string | null
          reference_number: string | null
          status: Database["public"]["Enums"]["payment_status"]
        }
        ComputedFields: never
        Insert: {
          amount?: number
          application_id: string
          candidate_visible?: boolean
          created_at?: string
          id?: string
          internal_note?: string | null
          payment_date?: string | null
          payment_method?: string | null
          reference_number?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Update: {
          amount?: number
          application_id?: string
          candidate_visible?: boolean
          created_at?: string
          id?: string
          internal_note?: string | null
          payment_date?: string | null
          payment_method?: string | null
          reference_number?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          current_job_title: string | null
          education: string | null
          email: string | null
          expected_salary: number | null
          experience_years: number | null
          full_name: string
          id: string
          phone: string | null
          preferred_category_id: string | null
          preferred_location: string | null
          professional_summary: string | null
          resume_name: string | null
          resume_path: string | null
          resume_uploaded_at: string | null
          skills: string[]
          state: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          current_job_title?: string | null
          education?: string | null
          email?: string | null
          expected_salary?: number | null
          experience_years?: number | null
          full_name?: string
          id: string
          phone?: string | null
          preferred_category_id?: string | null
          preferred_location?: string | null
          professional_summary?: string | null
          resume_name?: string | null
          resume_path?: string | null
          resume_uploaded_at?: string | null
          skills?: string[]
          state?: string | null
          updated_at?: string
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          current_job_title?: string | null
          education?: string | null
          email?: string | null
          expected_salary?: number | null
          experience_years?: number | null
          full_name?: string
          id?: string
          phone?: string | null
          preferred_category_id?: string | null
          preferred_location?: string | null
          professional_summary?: string | null
          resume_name?: string | null
          resume_path?: string | null
          resume_uploaded_at?: string | null
          skills?: string[]
          state?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_pref_cat_fk"
            columns: ["preferred_category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      resume_analysis_service_state: {
        Row: {
          feature: string
          message: string | null
          paused: boolean
          status_code: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          feature: string
          message?: string | null
          paused?: boolean
          status_code?: number | null
          updated_at?: string
        }
        Update: {
          feature?: string
          message?: string | null
          paused?: boolean
          status_code?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      saved_jobs: {
        Row: {
          candidate_id: string
          created_at: string
          id: string
          job_id: string
        }
        ComputedFields: never
        Insert: {
          candidate_id: string
          created_at?: string
          id?: string
          job_id: string
        }
        Update: {
          candidate_id?: string
          created_at?: string
          id?: string
          job_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_jobs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      service_enquiries: {
        Row: {
          assigned_to: string | null
          company: string | null
          created_at: string
          email: string
          enquiry_code: string
          id: string
          message: string
          name: string
          notes: string | null
          phone: string
          service: string
          status: Database["public"]["Enums"]["enquiry_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          company?: string | null
          created_at?: string
          email: string
          enquiry_code?: string
          id?: string
          message: string
          name: string
          notes?: string | null
          phone: string
          service: string
          status?: Database["public"]["Enums"]["enquiry_status"]
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          company?: string | null
          created_at?: string
          email?: string
          enquiry_code?: string
          id?: string
          message?: string
          name?: string
          notes?: string | null
          phone?: string
          service?: string
          status?: Database["public"]["Enums"]["enquiry_status"]
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      user_resumes: {
        Row: {
          content_json: NonNullable<Json>
          created_at: string
          design_json: NonNullable<Json>
          id: string
          template_id: string
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          content_json?: NonNullable<Json>
          created_at?: string
          design_json?: NonNullable<Json>
          id?: string
          template_id?: string
          title?: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          content_json?: NonNullable<Json>
          created_at?: string
          design_json?: NonNullable<Json>
          id?: string
          template_id?: string
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      claim_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      consume_admin_login_challenge: {
        Args: { challenge_id: string; digest: string }
        Returns: {
          auth_token_hash: string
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
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      next_job_code: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      app_role: "admin" | "recruiter" | "candidate"
      application_status:
        | "applied"
        | "under_review"
        | "shortlisted"
        | "interview_scheduled"
        | "interview_completed"
        | "document_verification"
        | "offer_released"
        | "selected"
        | "placed"
        | "payment_completed"
        | "rejected"
        | "withdrawn"
        | "on_hold"
        | "not_responding"
      employment_type:
        | "full_time"
        | "part_time"
        | "contract"
        | "temporary"
        | "internship"
      enquiry_status:
        | "new"
        | "contacted"
        | "in_progress"
        | "converted"
        | "closed"
      job_status:
        | "draft"
        | "published"
        | "hiring"
        | "interviewing"
        | "on_hold"
        | "closed"
        | "filled"
        | "expired"
      payment_status:
        | "not_applicable"
        | "pending"
        | "partially_paid"
        | "paid"
        | "failed"
        | "refunded"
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
      app_role: ["admin", "recruiter", "candidate"],
      application_status: [
        "applied",
        "under_review",
        "shortlisted",
        "interview_scheduled",
        "interview_completed",
        "document_verification",
        "offer_released",
        "selected",
        "placed",
        "payment_completed",
        "rejected",
        "withdrawn",
        "on_hold",
        "not_responding",
      ],
      employment_type: [
        "full_time",
        "part_time",
        "contract",
        "temporary",
        "internship",
      ],
      enquiry_status: [
        "new",
        "contacted",
        "in_progress",
        "converted",
        "closed",
      ],
      job_status: [
        "draft",
        "published",
        "hiring",
        "interviewing",
        "on_hold",
        "closed",
        "filled",
        "expired",
      ],
      payment_status: [
        "not_applicable",
        "pending",
        "partially_paid",
        "paid",
        "failed",
        "refunded",
      ],
    },
  },
} as const
