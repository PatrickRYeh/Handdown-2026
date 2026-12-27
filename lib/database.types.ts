
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "conversations": {
                  Row: {
                    "buyer_uid": string,"created_at": string,"id": string,"last_message": string | null,"last_message_at": string | null,"listing_id": string | null,"seller_uid": string
                  }
                  ComputedFields: never
                  Insert: {
                    "buyer_uid": string,"created_at"?: string,"id"?: string,"last_message"?: string | null,"last_message_at"?: string | null,"listing_id"?: string | null,"seller_uid": string
                  }
                  Update: {
                    "buyer_uid"?: string,"created_at"?: string,"id"?: string,"last_message"?: string | null,"last_message_at"?: string | null,"listing_id"?: string | null,"seller_uid"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_buyer_uid_fkey"
      columns: ["buyer_uid"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["uid"]
    },{
      foreignKeyName: "conversations_listing_id_fkey"
      columns: ["listing_id"]
isOneToOne: false
      referencedRelation: "listings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversations_seller_uid_fkey"
      columns: ["seller_uid"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["uid"]
    }
                  ]
                },"listing_images": {
                  Row: {
                    "id": string,"image_path": string,"listing_id": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"image_path": string,"listing_id": string,"position": number
                  }
                  Update: {
                    "id"?: string,"image_path"?: string,"listing_id"?: string,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "listing_images_listing_id_fkey"
      columns: ["listing_id"]
isOneToOne: false
      referencedRelation: "listings"
      referencedColumns: ["id"]
    }
                  ]
                },"listings": {
                  Row: {
                    "campus": string,"category": Database["public"]['Enums']["category"],"condition": Database["public"]['Enums']["condition"],"created_at": string,"description": string,"id": string,"offering_uid": string,"price_cents": number,"region_id": string | null,"status": Database["public"]['Enums']["listing_status"],"thumbnail_path": string | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "campus"?: string,"category": Database["public"]['Enums']["category"],"condition": Database["public"]['Enums']["condition"],"created_at"?: string,"description": string,"id"?: string,"offering_uid": string,"price_cents": number,"region_id"?: string | null,"status"?: Database["public"]['Enums']["listing_status"],"thumbnail_path"?: string | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "campus"?: string,"category"?: Database["public"]['Enums']["category"],"condition"?: Database["public"]['Enums']["condition"],"created_at"?: string,"description"?: string,"id"?: string,"offering_uid"?: string,"price_cents"?: number,"region_id"?: string | null,"status"?: Database["public"]['Enums']["listing_status"],"thumbnail_path"?: string | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "listings_offering_uid_fkey"
      columns: ["offering_uid"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["uid"]
    }
                  ]
                },"messages": {
                  Row: {
                    "content": string,"conversation_id": string,"created_at": string,"id": string,"read_at": string | null,"sender_uid": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"conversation_id": string,"created_at"?: string,"id"?: string,"read_at"?: string | null,"sender_uid": string
                  }
                  Update: {
                    "content"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"read_at"?: string | null,"sender_uid"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_uid_fkey"
      columns: ["sender_uid"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["uid"]
    }
                  ]
                },"moving_interest": {
                  Row: {
                    "created_at": string,"tier": Database["public"]['Enums']["moving_tier"],"uid": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"tier": Database["public"]['Enums']["moving_tier"],"uid": string
                  }
                  Update: {
                    "created_at"?: string,"tier"?: Database["public"]['Enums']["moving_tier"],"uid"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "moving_interest_uid_fkey"
      columns: ["uid"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["uid"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_path": string | null,"campus": string,"campus_region": string | null,"class_year": number | null,"created_at": string,"full_name": string,"major": string | null,"rating": number,"rating_count": number,"uid": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_path"?: string | null,"campus"?: string,"campus_region"?: string | null,"class_year"?: number | null,"created_at"?: string,"full_name"?: string,"major"?: string | null,"rating"?: number,"rating_count"?: number,"uid": string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_path"?: string | null,"campus"?: string,"campus_region"?: string | null,"class_year"?: number | null,"created_at"?: string,"full_name"?: string,"major"?: string | null,"rating"?: number,"rating_count"?: number,"uid"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"saved_listings": {
                  Row: {
                    "created_at": string,"listing_id": string,"uid": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"listing_id": string,"uid": string
                  }
                  Update: {
                    "created_at"?: string,"listing_id"?: string,"uid"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "saved_listings_listing_id_fkey"
      columns: ["listing_id"]
isOneToOne: false
      referencedRelation: "listings"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "saved_listings_uid_fkey"
      columns: ["uid"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["uid"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "create_listing":
{ Args: { "p_category": Database["public"]['Enums']["category"],"p_condition": Database["public"]['Enums']["condition"],"p_description": string,"p_id": string,"p_image_paths": (string)[],"p_price_cents": number,"p_region_id": string,"p_title": string }; Returns: undefined
                           },
"start_conversation":
{ Args: { "p_listing_id": string,"p_message": string,"p_message_id": string }; Returns: string
                           },
"unread_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "conversation_id": string,"unread": number
            }[]
                           },
"update_listing":
{ Args: { "p_category"?: Database["public"]['Enums']["category"],"p_condition"?: Database["public"]['Enums']["condition"],"p_description"?: string,"p_id": string,"p_image_paths"?: (string)[],"p_price_cents"?: number,"p_region_id"?: string,"p_title"?: string }; Returns: (string)[]
                           }
          }
          Enums: {
            "category": "furniture"|"apparel"|"electronics"|"books"|"other","condition": "new"|"like_new"|"good"|"fair"|"used","listing_status": "active"|"sold"|"deleted","moving_tier": "door_to_door"|"full_extraction"|"heavy_duty"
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "category": ["furniture", "apparel", "electronics", "books", "other"],"condition": ["new", "like_new", "good", "fair", "used"],"listing_status": ["active", "sold", "deleted"],"moving_tier": ["door_to_door", "full_extraction", "heavy_duty"]
          }
        }
} as const
