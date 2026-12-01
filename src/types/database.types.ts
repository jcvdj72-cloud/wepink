// Tipos de la base de datos (Fase 1).
// Se mantienen a mano; cuando haya Supabase CLI se pueden regenerar.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ReservationStatus =
  | "new"
  | "pending_payment"
  | "proof_sent"
  | "confirmed"
  | "delivered"
  | "cancelled";

export type ReservationOrigin = "catalog" | "live" | "whatsapp" | "raffle";

export type ProductAvailability = "available" | "sold_out" | "made_to_order";

export type RaffleStatus = "draft" | "active" | "finished" | "cancelled";

export type RaffleNumberStatus = "available" | "reserved" | "paid";

export type ReservationItemKind = "product" | "raffle_number";

export type PublicationType = "product" | "catalog" | "new_arrivals" | "raffle";

export type ThemeConfig = {
  background?: string;
  surface?: string;
  primary?: string;
  primarySoft?: string;
  rose?: string;
  text?: string;
  muted?: string;
  border?: string;
};

type AdminUserRow = {
  user_id: string;
  email: string;
  display_name: string | null;
  created_at: string;
};

type StoreSettingsRow = {
  id: number;
  store_name: string;
  tagline: string | null;
  whatsapp: string | null;
  instagram: string | null;
  logo_url: string | null;
  qr_image_url: string | null;
  payment_instructions: string | null;
  currency: string;
  timezone: string;
  reservation_ttl_minutes: number;
  theme_config: Json;
  created_at: string;
  updated_at: string;
};

type CategoryRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

type ProductRow = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  availability: ProductAvailability;
  images: string[];
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

type RaffleRow = {
  id: string;
  title: string;
  description: string | null;
  subtitle: string | null;
  rules: string | null;
  badge: string | null;
  image_url: string | null;
  prize_image_url: string | null;
  product_id: string | null;
  price_per_number: number;
  total_numbers: number;
  draw_at: string | null;
  status: RaffleStatus;
  show_buyer_names: boolean;
  occupied_display: string;
  occupied_emoji: string;
  columns_count: number;
  card_bg: string;
  accent: string;
  available_color: string;
  reserved_color: string;
  paid_color: string;
  winners_count: number;
  winning_numbers: number[];
  drawn_at: string | null;
  created_at: string;
  updated_at: string;
};

type ReservationRow = {
  id: string;
  code: string;
  customer_name: string;
  customer_phone: string;
  origin: ReservationOrigin;
  status: ReservationStatus;
  total: number;
  notes: string | null;
  cancellation_reason: string | null;
  expires_at: string | null;
  confirmed_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};

type RaffleNumberRow = {
  id: string;
  raffle_id: string;
  number: number;
  status: RaffleNumberStatus;
  reservation_id: string | null;
  buyer_name: string | null;
  buyer_phone: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};

type ReservationItemRow = {
  id: string;
  reservation_id: string;
  kind: ReservationItemKind;
  product_id: string | null;
  raffle_number_id: string | null;
  description: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  restock_on_cancel: boolean;
  created_at: string;
};

type PaymentProofRow = {
  id: string;
  reservation_id: string;
  storage_path: string;
  note: string | null;
  uploaded_at: string;
  reviewed_at: string | null;
};

type PublicationPostRow = {
  id: string;
  type: PublicationType;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  payload: Json;
  product_id: string | null;
  raffle_id: string | null;
  created_at: string;
  updated_at: string;
};

type PurchaseRow = {
  id: string;
  product_id: string | null;
  quantity: number;
  cost: number;
  note: string | null;
  created_at: string;
  updated_at: string;
};

type ExpenseRow = {
  id: string;
  amount: number;
  description: string;
  created_at: string;
  updated_at: string;
};

type PublicRaffleBoardRow = {
  id: string;
  title: string;
  description: string | null;
  subtitle: string | null;
  rules: string | null;
  badge: string | null;
  image_url: string | null;
  prize_image_url: string | null;
  product_id: string | null;
  price_per_number: number;
  total_numbers: number;
  draw_at: string | null;
  status: RaffleStatus;
  show_buyer_names: boolean;
  occupied_display: string;
  occupied_emoji: string;
  columns_count: number;
  card_bg: string;
  accent: string;
  available_color: string;
  reserved_color: string;
  paid_color: string;
  numbers: Json;
  taken_count: number;
  available_count: number;
  winners_count: number;
  winning_numbers: number[];
  drawn_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      admin_users: {
        Row: AdminUserRow;
        Insert: {
          user_id: string;
          email: string;
          display_name?: string | null;
          created_at?: string;
        };
        Update: Partial<{
          email: string;
          display_name: string | null;
        }>;
        Relationships: [];
      };
      store_settings: {
        Row: StoreSettingsRow;
        Insert: Partial<Omit<StoreSettingsRow, "id">> & { id?: number };
        Update: Partial<Omit<StoreSettingsRow, "id" | "created_at">>;
        Relationships: [];
      };
      categories: {
        Row: CategoryRow;
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<CategoryRow, "id" | "created_at">>;
        Relationships: [];
      };
      products: {
        Row: ProductRow;
        Insert: {
          id?: string;
          category_id?: string | null;
          name: string;
          slug: string;
          description?: string | null;
          price: number;
          stock?: number;
          availability?: ProductAvailability;
          images?: string[];
          is_active?: boolean;
          is_featured?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ProductRow, "id" | "created_at">>;
        Relationships: [];
      };
      raffles: {
        Row: RaffleRow;
        Insert: {
          id?: string;
          title: string;
          description?: string | null;
          subtitle?: string | null;
          rules?: string | null;
          badge?: string | null;
          image_url?: string | null;
          prize_image_url?: string | null;
          product_id?: string | null;
          price_per_number: number;
          total_numbers: number;
          draw_at?: string | null;
          status?: RaffleStatus;
          show_buyer_names?: boolean;
          occupied_display?: string;
          occupied_emoji?: string;
          columns_count?: number;
          card_bg?: string;
          accent?: string;
          available_color?: string;
          reserved_color?: string;
          paid_color?: string;
          winners_count?: number;
          winning_numbers?: number[];
          drawn_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<RaffleRow, "id" | "created_at">>;
        Relationships: [];
      };
      reservations: {
        Row: ReservationRow;
        Insert: {
          id?: string;
          code: string;
          customer_name: string;
          customer_phone: string;
          origin?: ReservationOrigin;
          status?: ReservationStatus;
          total?: number;
          notes?: string | null;
          cancellation_reason?: string | null;
          expires_at?: string | null;
          confirmed_at?: string | null;
          delivered_at?: string | null;
          cancelled_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ReservationRow, "id" | "code" | "created_at">>;
        Relationships: [];
      };
      raffle_numbers: {
        Row: RaffleNumberRow;
        Insert: {
          id?: string;
          raffle_id: string;
          number: number;
          status?: RaffleNumberStatus;
          reservation_id?: string | null;
          buyer_name?: string | null;
          buyer_phone?: string | null;
          paid_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<RaffleNumberRow, "id" | "created_at">>;
        Relationships: [];
      };
      reservation_items: {
        Row: ReservationItemRow;
        Insert: {
          id?: string;
          reservation_id: string;
          kind: ReservationItemKind;
          product_id?: string | null;
          raffle_number_id?: string | null;
          description: string;
          quantity?: number;
          unit_price: number;
          subtotal: number;
          restock_on_cancel?: boolean;
          created_at?: string;
        };
        Update: Partial<Omit<ReservationItemRow, "id" | "created_at">>;
        Relationships: [];
      };
      payment_proofs: {
        Row: PaymentProofRow;
        Insert: {
          id?: string;
          reservation_id: string;
          storage_path: string;
          note?: string | null;
          uploaded_at?: string;
          reviewed_at?: string | null;
        };
        Update: Partial<Omit<PaymentProofRow, "id">>;
        Relationships: [];
      };
      publication_posts: {
        Row: PublicationPostRow;
        Insert: {
          id?: string;
          type: PublicationType;
          title: string;
          subtitle?: string | null;
          image_url?: string | null;
          payload?: Json;
          product_id?: string | null;
          raffle_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<PublicationPostRow, "id" | "created_at">>;
        Relationships: [];
      };
      purchases: {
        Row: PurchaseRow;
        Insert: {
          id?: string;
          product_id?: string | null;
          quantity: number;
          cost?: number;
          note?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<PurchaseRow, "id" | "created_at">>;
        Relationships: [];
      };
      expenses: {
        Row: ExpenseRow;
        Insert: {
          id?: string;
          amount: number;
          description?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Omit<ExpenseRow, "id" | "created_at">>;
        Relationships: [];
      };
    };
    Views: {
      public_raffle_board: {
        Row: PublicRaffleBoardRow;
        Relationships: [];
      };
    };
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_admin_or_service: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      create_reservation: {
        Args: {
          p_customer_name: string;
          p_customer_phone: string;
          p_items: Json;
          p_origin?: ReservationOrigin;
          p_notes?: string | null;
        };
        Returns: {
          out_reservation_id: string;
          out_code: string;
          out_total: number;
          out_expires_at: string;
        }[];
      };
      create_raffle_numbers: {
        Args: {
          p_raffle_id: string;
          p_from?: number;
          p_to?: number | null;
        };
        Returns: number;
      };
      draw_raffle_winners: {
        Args: {
          p_raffle_id: string;
          p_winners?: number | null;
        };
        Returns: {
          number: number;
          buyer_name: string | null;
        }[];
      };
      reserve_raffle_numbers: {
        Args: {
          p_raffle_id: string;
          p_numbers: number[];
          p_customer_name: string;
          p_customer_phone: string;
        };
        Returns: {
          out_reservation_id: string;
          out_code: string;
          out_total: number;
          out_expires_at: string;
        }[];
      };
      cancel_reservation: {
        Args: {
          p_reservation_id: string;
          p_reason?: string | null;
        };
        Returns: undefined;
      };
      confirm_payment: {
        Args: { p_reservation_id: string };
        Returns: undefined;
      };
      mark_delivered: {
        Args: { p_reservation_id: string };
        Returns: undefined;
      };
      register_payment_proof: {
        Args: {
          p_reservation_id: string;
          p_storage_path: string;
        };
        Returns: undefined;
      };
      expire_reservations: {
        Args: Record<string, never>;
        Returns: number;
      };
    };
    Enums: {
      reservation_status: ReservationStatus;
      reservation_origin: ReservationOrigin;
      product_availability: ProductAvailability;
      raffle_status: RaffleStatus;
      raffle_number_status: RaffleNumberStatus;
      reservation_item_kind: ReservationItemKind;
      publication_type: PublicationType;
    };
    CompositeTypes: Record<string, never>;
  };
};
