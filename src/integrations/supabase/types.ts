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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      access_log: {
        Row: {
          action: string
          at: string
          case_id: string | null
          id: number
          target: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          at?: string
          case_id?: string | null
          id?: never
          target: string
          user_id?: string
          user_name?: string
        }
        Update: {
          action?: string
          at?: string
          case_id?: string | null
          id?: never
          target?: string
          user_id?: string
          user_name?: string
        }
        Relationships: []
      }
      case_members: {
        Row: {
          added_at: string
          case_id: string
          member_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          case_id: string
          member_name?: string
          user_id: string
        }
        Update: {
          added_at?: string
          case_id?: string
          member_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "case_members_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "case_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cases: {
        Row: {
          code: string
          created_at: string
          id: string
          lead_id: string
          lead_name: string
          location: string
          opened_on: string
          status: string
          summary: string
          title: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          id?: string
          lead_id?: string
          lead_name?: string
          location?: string
          opened_on?: string
          status?: string
          summary?: string
          title: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          lead_id?: string
          lead_name?: string
          location?: string
          opened_on?: string
          status?: string
          summary?: string
          title?: string
        }
        Relationships: []
      }
      decisions: {
        Row: {
          case_id: string
          conclusion: string
          created_at: string
          id: string
          reasoning: string
          reviewed: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          conclusion: string
          created_at?: string
          id?: string
          reasoning: string
          reviewed: string
          user_id?: string
          user_name?: string
        }
        Update: {
          case_id?: string
          conclusion?: string
          created_at?: string
          id?: string
          reasoning?: string
          reviewed?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "decisions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      evidence: {
        Row: {
          case_id: string
          collected_at: string
          content: string
          created_at: string
          extracted_dates: string[]
          extracted_names: string[]
          extracted_places: string[]
          id: string
          kind: string
          reliability: string
          source: string
          title: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          collected_at: string
          content?: string
          created_at?: string
          extracted_dates?: string[]
          extracted_names?: string[]
          extracted_places?: string[]
          id?: string
          kind: string
          reliability?: string
          source: string
          title: string
          user_id?: string
          user_name?: string
        }
        Update: {
          case_id?: string
          collected_at?: string
          content?: string
          created_at?: string
          extracted_dates?: string[]
          extracted_names?: string[]
          extracted_places?: string[]
          id?: string
          kind?: string
          reliability?: string
          source?: string
          title?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      flags: {
        Row: {
          case_id: string
          created_at: string
          evidence_ids: string[]
          id: string
          reviewed_by: string | null
          status: string
          summary: string
          type: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          evidence_ids?: string[]
          id?: string
          reviewed_by?: string | null
          status?: string
          summary: string
          type: string
        }
        Update: {
          case_id?: string
          created_at?: string
          evidence_ids?: string[]
          id?: string
          reviewed_by?: string | null
          status?: string
          summary?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "flags_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      footage_requests: {
        Row: {
          authorization_ref: string
          camera: string
          case_id: string
          created_at: string
          from_at: string
          id: string
          ref: string
          reviewed_by: string | null
          status: string
          to_at: string
          user_id: string
          user_name: string
        }
        ComputedFields: never
        Insert: {
          authorization_ref: string
          camera: string
          case_id: string
          created_at?: string
          from_at: string
          id?: string
          ref?: string
          reviewed_by?: string | null
          status?: string
          to_at: string
          user_id?: string
          user_name?: string
        }
        Update: {
          authorization_ref?: string
          camera?: string
          case_id?: string
          created_at?: string
          from_at?: string
          id?: string
          ref?: string
          reviewed_by?: string | null
          status?: string
          to_at?: string
          user_id?: string
          user_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "footage_requests_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          rank: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string
          full_name?: string
          id: string
          rank?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          rank?: string
        }
        Relationships: []
      }
      timeline_events: {
        Row: {
          at: string
          basis: string
          case_id: string
          created_at: string
          detail: string
          evidence_ids: string[]
          id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          at: string
          basis?: string
          case_id: string
          created_at?: string
          detail?: string
          evidence_ids?: string[]
          id?: string
          title: string
        }
        Update: {
          at?: string
          basis?: string
          case_id?: string
          created_at?: string
          detail?: string
          evidence_ids?: string[]
          id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "timeline_events_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "cases"
            referencedColumns: ["id"]
          },
        ]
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
      accessible_case_ids: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      display_name: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved: { Args: Record<PropertyKey, never>; Returns: boolean }
    }
    Enums: {
      app_role: "senior_official" | "investigator"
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
      app_role: ["senior_official", "investigator"],
    },
  },
} as const
