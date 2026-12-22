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
      coupons: {
        Row: {
          active: boolean
          code: string
          created_at: string
          expires_at: string | null
          first_purchase_only: boolean
          id: string
          kind: string
          value: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          expires_at?: string | null
          first_purchase_only?: boolean
          id?: string
          kind: string
          value: number
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          expires_at?: string | null
          first_purchase_only?: boolean
          id?: string
          kind?: string
          value?: number
        }
        Relationships: []
      }
      delivery_quotes: {
        Row: {
          ai_note: string | null
          bag_id: string | null
          city: string
          complement: string | null
          created_at: string
          distance_km: number
          expires_at: string
          id: string
          max_business_days: number
          min_business_days: number
          neighborhood: string
          postal_code: string
          price_cents: number
          quoted_items: Json | null
          shipping_carrier: string | null
          shipping_service: string | null
          shipping_service_id: string | null
          state: string
          street: string
          street_number: string
        }
        ComputedFields: never
        Insert: {
          ai_note?: string | null
          bag_id?: string | null
          city: string
          complement?: string | null
          created_at?: string
          distance_km?: number
          expires_at?: string
          id?: string
          max_business_days: number
          min_business_days: number
          neighborhood: string
          postal_code: string
          price_cents: number
          quoted_items?: Json | null
          shipping_carrier?: string | null
          shipping_service?: string | null
          shipping_service_id?: string | null
          state: string
          street: string
          street_number: string
        }
        Update: {
          ai_note?: string | null
          bag_id?: string | null
          city?: string
          complement?: string | null
          created_at?: string
          distance_km?: number
          expires_at?: string
          id?: string
          max_business_days?: number
          min_business_days?: number
          neighborhood?: string
          postal_code?: string
          price_cents?: number
          quoted_items?: Json | null
          shipping_carrier?: string | null
          shipping_service?: string | null
          shipping_service_id?: string | null
          state?: string
          street?: string
          street_number?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_quotes_bag_id_fkey"
            columns: ["bag_id"]
            isOneToOne: false
            referencedRelation: "shopping_bags"
            referencedColumns: ["id"]
          },
        ]
      }
      excel_sales_sync: {
        Row: {
          applied_totals: NonNullable<Json>
          id: boolean
          last_error: string | null
          last_synced_at: string | null
          lock_token: string | null
          locked_until: string | null
          pending: Json | null
          started_at: string
        }
        ComputedFields: never
        Insert: {
          applied_totals?: NonNullable<Json>
          id?: boolean
          last_error?: string | null
          last_synced_at?: string | null
          lock_token?: string | null
          locked_until?: string | null
          pending?: Json | null
          started_at?: string
        }
        Update: {
          applied_totals?: NonNullable<Json>
          id?: boolean
          last_error?: string | null
          last_synced_at?: string | null
          lock_token?: string | null
          locked_until?: string | null
          pending?: Json | null
          started_at?: string
        }
        Relationships: []
      }
      order_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          order_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          order_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total_cents: number
          order_id: string
          product_id: string
          product_name: string
          quantity: number
          unit_price_cents: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total_cents: number
          order_id: string
          product_id: string
          product_name: string
          quantity: number
          unit_price_cents: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total_cents?: number
          order_id?: string
          product_id?: string
          product_name?: string
          quantity?: number
          unit_price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          archived_at: string | null
          bag_id: string | null
          cancellation_reason: string | null
          cancellation_requested_at: string | null
          cancelled_at: string | null
          coupon_code: string | null
          created_at: string
          customer_document: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string
          discount_cents: number
          id: string
          mp_error: string | null
          mp_expires_at: string | null
          mp_payment_id: string | null
          mp_payment_status: string | null
          mp_qr_base64: string | null
          mp_qr_code: string | null
          mp_refund_id: string | null
          order_code: string
          paid_at: string | null
          payment_confirmed_by: string | null
          payment_reported_at: string | null
          quote_id: string
          refund_recorded_at: string | null
          shipping_cart_error: string | null
          shipping_cart_id: string | null
          shipping_cents: number
          shipping_status: string | null
          shipping_submission_state: string
          status: string
          subtotal_cents: number
          total_cents: number
          tracking_checked_at: string | null
          tracking_code: string | null
          tracking_error: string | null
          user_id: string | null
          whatsapp_notifications: boolean
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          bag_id?: string | null
          cancellation_reason?: string | null
          cancellation_requested_at?: string | null
          cancelled_at?: string | null
          coupon_code?: string | null
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          discount_cents?: number
          id?: string
          mp_error?: string | null
          mp_expires_at?: string | null
          mp_payment_id?: string | null
          mp_payment_status?: string | null
          mp_qr_base64?: string | null
          mp_qr_code?: string | null
          mp_refund_id?: string | null
          order_code: string
          paid_at?: string | null
          payment_confirmed_by?: string | null
          payment_reported_at?: string | null
          quote_id: string
          refund_recorded_at?: string | null
          shipping_cart_error?: string | null
          shipping_cart_id?: string | null
          shipping_cents: number
          shipping_status?: string | null
          shipping_submission_state?: string
          status?: string
          subtotal_cents: number
          total_cents: number
          tracking_checked_at?: string | null
          tracking_code?: string | null
          tracking_error?: string | null
          user_id?: string | null
          whatsapp_notifications?: boolean
        }
        Update: {
          archived_at?: string | null
          bag_id?: string | null
          cancellation_reason?: string | null
          cancellation_requested_at?: string | null
          cancelled_at?: string | null
          coupon_code?: string | null
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          discount_cents?: number
          id?: string
          mp_error?: string | null
          mp_expires_at?: string | null
          mp_payment_id?: string | null
          mp_payment_status?: string | null
          mp_qr_base64?: string | null
          mp_qr_code?: string | null
          mp_refund_id?: string | null
          order_code?: string
          paid_at?: string | null
          payment_confirmed_by?: string | null
          payment_reported_at?: string | null
          quote_id?: string
          refund_recorded_at?: string | null
          shipping_cart_error?: string | null
          shipping_cart_id?: string | null
          shipping_cents?: number
          shipping_status?: string | null
          shipping_submission_state?: string
          status?: string
          subtotal_cents?: number
          total_cents?: number
          tracking_checked_at?: string | null
          tracking_code?: string | null
          tracking_error?: string | null
          user_id?: string | null
          whatsapp_notifications?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "orders_bag_id_fkey"
            columns: ["bag_id"]
            isOneToOne: false
            referencedRelation: "shopping_bags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "delivery_quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_notification_keys: {
        Row: {
          created_at: string
          reference: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reference: string
          token?: string
        }
        Update: {
          created_at?: string
          reference?: string
          token?: string
        }
        Relationships: []
      }
      product_availability: {
        Row: {
          product_id: string
          sold_out: boolean
        }
        ComputedFields: never
        Insert: {
          product_id: string
          sold_out?: boolean
        }
        Update: {
          product_id?: string
          sold_out?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          city: string
          complement: string
          created_at: string
          full_name: string
          neighborhood: string
          phone: string
          postal_code: string
          state: string
          street: string
          street_number: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          complement?: string
          created_at?: string
          full_name?: string
          neighborhood?: string
          phone?: string
          postal_code?: string
          state?: string
          street?: string
          street_number?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          city?: string
          complement?: string
          created_at?: string
          full_name?: string
          neighborhood?: string
          phone?: string
          postal_code?: string
          state?: string
          street?: string
          street_number?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reservations: {
        Row: {
          arrived_at: string | null
          bag_id: string | null
          city: string
          complement: string | null
          created_at: string
          customer_document: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string
          id: string
          mp_error: string | null
          mp_payment_id: string | null
          mp_payment_status: string | null
          mp_qr_base64: string | null
          mp_qr_code: string | null
          neighborhood: string
          notified_at: string | null
          paid_at: string | null
          postal_code: string
          product_id: string
          product_name: string
          quantity: number
          shipping_cart_id: string | null
          shipping_error: string | null
          state: string
          status: string
          street: string
          street_number: string
          unit_price_cents: number
          whatsapp_consent: boolean
        }
        ComputedFields: never
        Insert: {
          arrived_at?: string | null
          bag_id?: string | null
          city: string
          complement?: string | null
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          id?: string
          mp_error?: string | null
          mp_payment_id?: string | null
          mp_payment_status?: string | null
          mp_qr_base64?: string | null
          mp_qr_code?: string | null
          neighborhood: string
          notified_at?: string | null
          paid_at?: string | null
          postal_code: string
          product_id: string
          product_name: string
          quantity?: number
          shipping_cart_id?: string | null
          shipping_error?: string | null
          state: string
          status?: string
          street: string
          street_number: string
          unit_price_cents: number
          whatsapp_consent?: boolean
        }
        Update: {
          arrived_at?: string | null
          bag_id?: string | null
          city?: string
          complement?: string | null
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          id?: string
          mp_error?: string | null
          mp_payment_id?: string | null
          mp_payment_status?: string | null
          mp_qr_base64?: string | null
          mp_qr_code?: string | null
          neighborhood?: string
          notified_at?: string | null
          paid_at?: string | null
          postal_code?: string
          product_id?: string
          product_name?: string
          quantity?: number
          shipping_cart_id?: string | null
          shipping_error?: string | null
          state?: string
          status?: string
          street?: string
          street_number?: string
          unit_price_cents?: number
          whatsapp_consent?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reservations_bag_id_fkey"
            columns: ["bag_id"]
            isOneToOne: false
            referencedRelation: "shopping_bags"
            referencedColumns: ["id"]
          },
        ]
      }
      shopping_bags: {
        Row: {
          created_at: string
          id: string
          items: NonNullable<Json>
          updated_at: string
          whatsapp_phone: string | null
          whatsapp_reminded_at: string | null
          whatsapp_reminder_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          updated_at?: string
          whatsapp_phone?: string | null
          whatsapp_reminded_at?: string | null
          whatsapp_reminder_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          items?: NonNullable<Json>
          updated_at?: string
          whatsapp_phone?: string | null
          whatsapp_reminded_at?: string | null
          whatsapp_reminder_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_bot_settings: {
        Row: {
          account_blocked: boolean
          account_event: string | null
          enabled: boolean
          id: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_blocked?: boolean
          account_event?: string | null
          enabled?: boolean
          id?: boolean
          updated_at?: string
        }
        Update: {
          account_blocked?: boolean
          account_event?: string | null
          enabled?: boolean
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_consent_requests: {
        Row: {
          allowed: boolean
          bag_id: string
          confirmed_at: string | null
          created_at: string
          expires_at: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          allowed: boolean
          bag_id: string
          confirmed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          phone: string
        }
        Update: {
          allowed?: boolean
          bag_id?: string
          confirmed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          phone?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_consent_requests_bag_id_fkey"
            columns: ["bag_id"]
            isOneToOne: true
            referencedRelation: "shopping_bags"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_contacts: {
        Row: {
          created_at: string
          opted_in_at: string | null
          opted_out_at: string | null
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          opted_in_at?: string | null
          opted_out_at?: string | null
          phone: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          opted_in_at?: string | null
          opted_out_at?: string | null
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_inbound_messages: {
        Row: {
          id: string
          next_retry_at: string
          payload: NonNullable<Json>
          phone: string
          received_at: string
          reply_error: string | null
          reply_provider_message_id: string | null
          reply_status: string
        }
        ComputedFields: never
        Insert: {
          id: string
          next_retry_at?: string
          payload: NonNullable<Json>
          phone: string
          received_at?: string
          reply_error?: string | null
          reply_provider_message_id?: string | null
          reply_status?: string
        }
        Update: {
          id?: string
          next_retry_at?: string
          payload?: NonNullable<Json>
          phone?: string
          received_at?: string
          reply_error?: string | null
          reply_provider_message_id?: string | null
          reply_status?: string
        }
        Relationships: []
      }
      whatsapp_outbound_messages: {
        Row: {
          accepted_at: string | null
          attempts: number
          created_at: string
          dedupe_key: string
          delivered_at: string | null
          error: string | null
          failed_at: string | null
          id: string
          kind: string
          next_retry_at: string | null
          payload: NonNullable<Json>
          phone: string
          provider_message_id: string | null
          read_at: string | null
          sent_at: string | null
          status: string
          status_history: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          attempts?: number
          created_at?: string
          dedupe_key: string
          delivered_at?: string | null
          error?: string | null
          failed_at?: string | null
          id?: string
          kind: string
          next_retry_at?: string | null
          payload?: NonNullable<Json>
          phone: string
          provider_message_id?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          status_history?: NonNullable<Json>
        }
        Update: {
          accepted_at?: string | null
          attempts?: number
          created_at?: string
          dedupe_key?: string
          delivered_at?: string | null
          error?: string | null
          failed_at?: string | null
          id?: string
          kind?: string
          next_retry_at?: string | null
          payload?: NonNullable<Json>
          phone?: string
          provider_message_id?: string | null
          read_at?: string | null
          sent_at?: string | null
          status?: string
          status_history?: NonNullable<Json>
        }
        Relationships: []
      }
      whatsapp_status_callbacks: {
        Row: {
          delivery_id: string
          payload: NonNullable<Json>
          processed_at: string | null
          provider_at: string | null
          provider_id: string
          status: string
          status_index: number
        }
        ComputedFields: never
        Insert: {
          delivery_id: string
          payload: NonNullable<Json>
          processed_at?: string | null
          provider_at?: string | null
          provider_id: string
          status: string
          status_index: number
        }
        Update: {
          delivery_id?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          provider_at?: string | null
          provider_id?: string
          status?: string
          status_index?: number
        }
        Relationships: []
      }
      whatsapp_webhook_events: {
        Row: {
          delivery_id: string
          event: string
          id: string
          next_retry_at: string
          payload: NonNullable<Json>
          processed_at: string | null
          processing_error: string | null
          received_at: string
        }
        ComputedFields: never
        Insert: {
          delivery_id: string
          event: string
          id?: string
          next_retry_at?: string
          payload: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Update: {
          delivery_id?: string
          event?: string
          id?: string
          next_retry_at?: string
          payload?: NonNullable<Json>
          processed_at?: string | null
          processing_error?: string | null
          received_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_excel_sales_sync: {
        Args: { p_token: string }
        Returns: {
          applied_totals: NonNullable<Json>
          id: boolean
          last_error: string | null
          last_synced_at: string | null
          lock_token: string | null
          locked_until: string | null
          pending: Json | null
          started_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "excel_sales_sync"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      confirm_whatsapp_consent: { Args: { p_event: string }; Returns: number }
      create_stock_order: {
        Args: {
          p_applied: Json
          p_checked_at: string
          p_items: Json
          p_order: Json
          p_stock: Json
        }
        Returns: Json
      }
      excel_sales_totals: { Args: Record<PropertyKey, never>; Returns: Json }
      excel_stock_available: {
        Args: { p_applied: Json; p_stock: Json }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      process_whatsapp_inbox: { Args: { p_event: string }; Returns: boolean }
      reconcile_whatsapp_statuses: { Args: { p_id: string }; Returns: number }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
