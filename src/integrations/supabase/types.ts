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
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      subjects: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          name: string
          test_count: number
          updated_at: string
          institute_id: string | null
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          name: string
          test_count?: number
          updated_at?: string
          institute_id?: string | null
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          name?: string
          test_count?: number
          updated_at?: string
          institute_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subjects_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes"
            referencedColumns: ["id"]
          }
        ]
      }
      test_papers: {
        Row: {
          created_at: string
          date: string | null
          has_attempt: boolean | null
          has_download: boolean | null
          has_view: boolean | null
          id: string
          pdf_url: string | null
          subject_id: string
          title: string
          type: string
          updated_at: string
          institute_id: string | null
          total_questions: number | null
          total_time: number | null
          negative_marking: number | null
          total_marks: number | null
          syllabus: string | null
          syllabus_url: string | null
        }
        Insert: {
          created_at?: string
          date?: string | null
          has_attempt?: boolean | null
          has_download?: boolean | null
          has_view?: boolean | null
          id?: string
          pdf_url?: string | null
          subject_id: string
          title: string
          type: string
          updated_at?: string
          institute_id?: string | null
          total_questions?: number | null
          total_time?: number | null
          negative_marking?: number | null
          total_marks?: number | null
          syllabus?: string | null
          syllabus_url?: string | null
        }
        Update: {
          created_at?: string
          date?: string | null
          has_attempt?: boolean | null
          has_download?: boolean | null
          has_view?: boolean | null
          id?: string
          pdf_url?: string | null
          subject_id?: string
          title?: string
          type?: string
          updated_at?: string
          institute_id?: string | null
          total_questions?: number | null
          total_time?: number | null
          negative_marking?: number | null
          total_marks?: number | null
          syllabus?: string | null
          syllabus_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "test_papers_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "test_papers_institute_id_fkey"
            columns: ["institute_id"]
            isOneToOne: false
            referencedRelation: "institutes"
            referencedColumns: ["id"]
          }
        ]
      }
      ,
      institutes: {
        Row: {
          id: string
          name: string
          short_name: string
          logo_url: string | null
          description: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          short_name: string
          logo_url?: string | null
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          short_name?: string
          logo_url?: string | null
          description?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      ,
      quiz_questions: {
        Row: {
          id: string
          test_paper_id: string
          question_number: number
          question_text: string
          options: Json
          correct_option_index: number
          explanation: string | null
          image_url: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          test_paper_id: string
          question_number: number
          question_text: string
          options: Json
          correct_option_index?: number
          explanation?: string | null
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          test_paper_id?: string
          question_number?: number
          question_text?: string
          options?: Json
          correct_option_index?: number
          explanation?: string | null
          image_url?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_questions_test_paper_id_fkey"
            columns: ["test_paper_id"]
            isOneToOne: false
            referencedRelation: "test_papers"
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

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
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
  : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
  : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
  ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
  : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const

export interface Institute {
  id: string;
  name: string;
  short_name: string;
  logo_url?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface InstituteRow extends Institute { }

export interface InstituteInsert {
  name: string;
  short_name: string;
  logo_url?: string;
  description?: string;
}

export interface InstituteUpdate {
  name?: string;
  short_name?: string;
  logo_url?: string;
  description?: string;
}

export interface Subject {
  id: string;
  name: string;
  icon: string;
  test_count: number;
  institute_id: string; // Add institute_id to subjects
  created_at: string;
  updated_at: string;
}

export interface SubjectRow extends Subject { }

export interface SubjectInsert {
  name: string;
  icon: string;
  test_count?: number;
  institute_id: string;
}

export interface SubjectUpdate {
  name?: string;
  icon?: string;
  test_count?: number;
  institute_id?: string;
}

export interface TestPaper {
  id: string;
  title: string;
  type: string;
  date: string | null;
  has_view: boolean;
  has_download: boolean;
  has_attempt: boolean;
  pdf_url: string | null;
  subject_id: string;
  institute_id: string; // Add institute_id to test papers
  created_at: string;
  updated_at: string;
}

export interface TestPaperRow extends TestPaper { }

export interface TestPaperInsert {
  title: string;
  type: string;
  date?: string | null;
  has_view?: boolean;
  has_download?: boolean;
  has_attempt?: boolean;
  pdf_url?: string | null;
  subject_id: string;
  institute_id: string;
}

export interface TestPaperUpdate {
  title?: string;
  type?: string;
  date?: string | null;
  has_view?: boolean;
  has_download?: boolean;
  has_attempt?: boolean;
  pdf_url?: string | null;
  subject_id?: string;
  institute_id?: string;
}
