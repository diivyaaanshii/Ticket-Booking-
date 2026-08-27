-- CreateTable: users
CREATE TABLE IF NOT EXISTS "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'customer',
    "phone" TEXT,
    "avatar" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable: venues
CREATE TABLE IF NOT EXISTS "venues" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL DEFAULT 'Maharashtra',
    "address" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'cinema',
    "total_capacity" INTEGER NOT NULL,
    "layout" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "venues_pkey" PRIMARY KEY ("id")
);

-- CreateTable: events
CREATE TABLE IF NOT EXISTS "events" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "tagline" TEXT,
    "description" TEXT,
    "banner_url" TEXT NOT NULL,
    "venue_id" TEXT NOT NULL,
    "venue_name" TEXT NOT NULL,
    "city" TEXT,
    "state" TEXT,
    "is_streamed_online" BOOLEAN NOT NULL DEFAULT false,
    "stream_platform" TEXT,
    "date" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "duration_minutes" INTEGER NOT NULL DEFAULT 120,
    "rating" TEXT DEFAULT 'U/A',
    "genre" JSONB NOT NULL DEFAULT '[]',
    "category_pricing" JSONB NOT NULL,
    "currency" TEXT DEFAULT 'INR',
    "status" TEXT NOT NULL DEFAULT 'active',
    "organiser_id" TEXT,
    "organiser_name" TEXT,
    "hold_ttl_seconds" INTEGER NOT NULL DEFAULT 600,
    "total_seats" INTEGER NOT NULL,
    "available_seats_count" INTEGER NOT NULL,
    "held_seats_count" INTEGER NOT NULL DEFAULT 0,
    "booked_seats_count" INTEGER NOT NULL DEFAULT 0,
    "waitlist_counts" JSONB NOT NULL DEFAULT '{"VIP":0,"PREMIUM":0,"STANDARD":0,"ACCESSIBLE":0}',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable: seats
CREATE TABLE IF NOT EXISTS "seats" (
    "id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "row" TEXT NOT NULL,
    "col" INTEGER NOT NULL,
    "label" TEXT NOT NULL,
    "category_code" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'available',
    "held_by" TEXT,
    "held_by_name" TEXT,
    "held_expires_at" BIGINT,
    "hold_duration_seconds" INTEGER DEFAULT 600,
    "booked_by" TEXT,
    "booked_by_name" TEXT,
    "booking_ref" TEXT,
    "offered_to" TEXT,
    "offered_to_name" TEXT,
    "offer_expires_at" BIGINT,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "seats_pkey" PRIMARY KEY ("event_id","id")
);

-- CreateTable: bookings
CREATE TABLE IF NOT EXISTS "bookings" (
    "id" TEXT NOT NULL,
    "booking_ref" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_title" TEXT NOT NULL,
    "event_type" TEXT NOT NULL,
    "event_date" TEXT NOT NULL,
    "event_time" TEXT NOT NULL,
    "event_banner_url" TEXT,
    "venue_name" TEXT NOT NULL,
    "seats" JSONB NOT NULL,
    "customer_id" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_email" TEXT NOT NULL,
    "customer_phone" TEXT,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "service_fee" DOUBLE PRECISION NOT NULL,
    "tax" DOUBLE PRECISION NOT NULL,
    "total_amount" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'confirmed',
    "payment_method" TEXT DEFAULT 'UPI / Credit Card',
    "qr_code_data_url" TEXT NOT NULL,
    "verification_token" TEXT NOT NULL,
    "checked_in_at" BIGINT,
    "gate_scanned_by" TEXT,
    "cancellation_reason" TEXT,
    "cancelled_at" BIGINT,
    "refund_amount" DOUBLE PRECISION,
    "created_at" BIGINT NOT NULL,

    CONSTRAINT "bookings_pkey" PRIMARY KEY ("id")
);

-- CreateTable: waitlist_entries
CREATE TABLE IF NOT EXISTS "waitlist_entries" (
    "id" TEXT NOT NULL,
    "event_id" TEXT NOT NULL,
    "event_title" TEXT NOT NULL,
    "category_code" TEXT NOT NULL,
    "customer_id" TEXT NOT NULL,
    "customer_name" TEXT NOT NULL,
    "customer_email" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'waiting',
    "offered_seat_id" TEXT,
    "offered_seat_label" TEXT,
    "offered_at" BIGINT,
    "offer_expires_at" BIGINT,
    "claim_token" TEXT,
    "claimed_at" BIGINT,
    "created_at" BIGINT NOT NULL,

    CONSTRAINT "waitlist_entries_pkey" PRIMARY KEY ("id")
);

-- CreateTable: email_notifications
CREATE TABLE IF NOT EXISTS "email_notifications" (
    "id" TEXT NOT NULL,
    "recipient_email" TEXT NOT NULL,
    "recipient_name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "content_html" TEXT NOT NULL,
    "qr_code_data_url" TEXT,
    "claim_url" TEXT,
    "claim_token" TEXT,
    "event_id" TEXT,
    "booking_ref" TEXT,
    "sent_at" BIGINT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "email_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable: app_notifications
CREATE TABLE IF NOT EXISTS "app_notifications" (
    "id" TEXT NOT NULL,
    "user_id" TEXT,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "data" JSONB,
    "created_at" BIGINT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "app_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable: email_templates
CREATE TABLE IF NOT EXISTS "email_templates" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "description" TEXT,
    "body_html" TEXT NOT NULL,
    "variables" JSONB NOT NULL,
    "last_updated" BIGINT,
    "updated_by" TEXT,
    "category" TEXT DEFAULT 'booking',
    "is_default" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable: system_configs
CREATE TABLE IF NOT EXISTS "system_configs" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "default_hold_ttl_seconds" INTEGER NOT NULL DEFAULT 600,
    "waitlist_offer_window_seconds" INTEGER NOT NULL DEFAULT 300,
    "enable_simulated_delay" BOOLEAN NOT NULL DEFAULT false,
    "simulated_network_latency_ms" INTEGER NOT NULL DEFAULT 50,
    "auto_expire_interval_ms" INTEGER NOT NULL DEFAULT 1000,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "system_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndexes
CREATE UNIQUE INDEX IF NOT EXISTS "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "seats_event_id_id_key" ON "seats"("event_id", "id");
CREATE UNIQUE INDEX IF NOT EXISTS "seats_event_id_label_key" ON "seats"("event_id", "label");
CREATE INDEX IF NOT EXISTS "seats_event_id_status_idx" ON "seats"("event_id", "status");
CREATE INDEX IF NOT EXISTS "seats_held_expires_at_idx" ON "seats"("held_expires_at");
CREATE INDEX IF NOT EXISTS "seats_offer_expires_at_idx" ON "seats"("offer_expires_at");
CREATE UNIQUE INDEX IF NOT EXISTS "bookings_booking_ref_key" ON "bookings"("booking_ref");
CREATE INDEX IF NOT EXISTS "bookings_customer_id_idx" ON "bookings"("customer_id");
CREATE INDEX IF NOT EXISTS "bookings_event_id_idx" ON "bookings"("event_id");
CREATE INDEX IF NOT EXISTS "bookings_status_idx" ON "bookings"("status");
CREATE UNIQUE INDEX IF NOT EXISTS "waitlist_entries_claim_token_key" ON "waitlist_entries"("claim_token");
CREATE INDEX IF NOT EXISTS "waitlist_entries_event_id_category_code_status_idx" ON "waitlist_entries"("event_id", "category_code", "status");
CREATE INDEX IF NOT EXISTS "waitlist_entries_customer_id_idx" ON "waitlist_entries"("customer_id");
CREATE INDEX IF NOT EXISTS "email_notifications_recipient_email_idx" ON "email_notifications"("recipient_email");
CREATE INDEX IF NOT EXISTS "email_notifications_sent_at_idx" ON "email_notifications"("sent_at");
CREATE INDEX IF NOT EXISTS "app_notifications_user_id_idx" ON "app_notifications"("user_id");
CREATE INDEX IF NOT EXISTS "app_notifications_created_at_idx" ON "app_notifications"("created_at");
CREATE UNIQUE INDEX IF NOT EXISTS "email_templates_type_key" ON "email_templates"("type");

-- Foreign Keys
ALTER TABLE "events" ADD CONSTRAINT "events_venue_id_fkey" FOREIGN KEY ("venue_id") REFERENCES "venues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "seats" ADD CONSTRAINT "seats_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "seats" ADD CONSTRAINT "seats_held_by_fkey" FOREIGN KEY ("held_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "seats" ADD CONSTRAINT "seats_booked_by_fkey" FOREIGN KEY ("booked_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "seats" ADD CONSTRAINT "seats_booking_ref_fkey" FOREIGN KEY ("booking_ref") REFERENCES "bookings"("booking_ref") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "waitlist_entries" ADD CONSTRAINT "waitlist_entries_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "waitlist_entries" ADD CONSTRAINT "waitlist_entries_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "app_notifications" ADD CONSTRAINT "app_notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
