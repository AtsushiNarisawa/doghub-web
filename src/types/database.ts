export type Database = {
  public: {
    Tables: {
      customers: {
        Row: {
          id: string;
          phone: string;
          email: string;
          last_name: string;
          first_name: string;
          last_name_kana: string;
          first_name_kana: string;
          postal_code: string | null;
          address: string | null;
          source: "web" | "line" | "phone" | "walk_in";
          line_id: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          phone: string;
          email: string;
          last_name: string;
          first_name: string;
          last_name_kana: string;
          first_name_kana: string;
          postal_code?: string | null;
          address?: string | null;
          source?: "web" | "line" | "phone" | "walk_in";
          line_id?: string | null;
          notes?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["customers"]["Insert"]>;
      };
      dogs: {
        Row: {
          id: string;
          customer_id: string;
          name: string;
          breed: string;
          weight: number;
          age: number | null;
          birth_date: string | null;
          sex: "male" | "female" | null;
          neutered: boolean;
          rabies_vaccine_expires_at: string | null;
          mixed_vaccine_expires_at: string | null;
          allergies: string | null;
          meal_notes: string | null;
          medication_notes: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          name: string;
          breed: string;
          weight: number;
          age?: number | null;
          birth_date?: string | null;
          sex?: "male" | "female" | null;
          neutered?: boolean;
          rabies_vaccine_expires_at?: string | null;
          mixed_vaccine_expires_at?: string | null;
          allergies?: string | null;
          meal_notes?: string | null;
          medication_notes?: string | null;
          notes?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["dogs"]["Insert"]>;
      };
      reservations: {
        Row: {
          id: string;
          customer_id: string;
          plan: "spot" | "4h" | "8h" | "stay";
          date: string;
          checkin_time: string;
          checkout_date: string | null;
          status: "confirmed" | "pending" | "cancelled" | "completed" | "no_show";
          total_price: number | null;
          extra_hours_fee: number;
          walk_option: boolean;
          destination: string | null;
          early_morning: boolean;
          referral_source: string | null;
          /** 予約の前30日以内の流入元（utm 等・2026-12-12〜） */
          attribution: Record<string, string> | null;
          notes: string | null;
          admin_notes: string | null;
          /** 宿泊のチェックアウト後に付けた半日・1日。CO日の day_booked に頭数分を数える */
          checkout_addon_plan: "4h" | "8h" | null;
          /** 宿泊のチェックイン前に付けた半日・1日（部屋数には数えない） */
          checkin_addon_plan: "4h" | "8h" | null;
          /** チェックイン前の半日・1日の開始時刻 "HH:mm:ss" */
          checkin_addon_from: string | null;
          source: "web" | "line" | "phone" | "walk_in";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          customer_id: string;
          plan: "spot" | "4h" | "8h" | "stay";
          date: string;
          checkin_time: string;
          checkout_date?: string | null;
          status?: "confirmed" | "pending" | "cancelled" | "completed" | "no_show";
          total_price?: number | null;
          extra_hours_fee?: number;
          walk_option?: boolean;
          destination?: string | null;
          early_morning?: boolean;
          referral_source?: string | null;
          attribution?: Record<string, string> | null;
          notes?: string | null;
          admin_notes?: string | null;
          checkout_addon_plan?: "4h" | "8h" | null;
          checkin_addon_plan?: "4h" | "8h" | null;
          checkin_addon_from?: string | null;
          source?: "web" | "line" | "phone" | "walk_in";
        };
        Update: Partial<Database["public"]["Tables"]["reservations"]["Insert"]>;
      };
      reservation_dogs: {
        Row: {
          id: string;
          reservation_id: string;
          dog_id: string;
        };
        Insert: {
          id?: string;
          reservation_id: string;
          dog_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["reservation_dogs"]["Insert"]>;
      };
      daily_capacity: {
        Row: {
          date: string;
          stay_limit: number;
          day_limit: number;
          stay_booked: number;
          day_booked: number;
          closed: boolean;
          /** true=Web予約のみ停止（お客様は×満席＋お問い合わせ導線／スタッフの管理画面入力は可）。店を閉めるのは closed */
          web_closed: boolean;
          /** true=午後から営業（宿泊のみ）。お客様の日帰り・14時前のお預け・前夜からの宿泊を止める（判定は lib/booking-rules.ts） */
          afternoon_only: boolean;
          /** true=種類ごとのWeb受付停止（宿泊・1日・半日）。お客様のWeb/LINE予約だけ止める（判定は lib/booking-rules.ts・2026-11-29） */
          web_stop_stay: boolean;
          web_stop_8h: boolean;
          web_stop_4h: boolean;
          note: string | null;
          updated_at: string;
        };
        Insert: {
          date: string;
          stay_limit?: number;
          day_limit?: number;
          stay_booked?: number;
          day_booked?: number;
          closed?: boolean;
          web_closed?: boolean;
          afternoon_only?: boolean;
          web_stop_stay?: boolean;
          web_stop_8h?: boolean;
          web_stop_4h?: boolean;
          note?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["daily_capacity"]["Insert"]>;
      };
    };
  };
};
