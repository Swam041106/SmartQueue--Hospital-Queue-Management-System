CREATE TYPE user_role   AS ENUM ('patient','staff','admin');
CREATE TYPE appt_status AS ENUM ('waiting','called','served','skipped','absent','cancelled');
CREATE TYPE appt_type   AS ENUM ('online','walkin');
CREATE TABLE users (
  id SERIAL PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(20), password_hash TEXT NOT NULL, role user_role NOT NULL DEFAULT 'patient',
  is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE hospitals (
  id SERIAL PRIMARY KEY, name VARCHAR(150) NOT NULL, city VARCHAR(100) NOT NULL, address TEXT, phone VARCHAR(20),
  is_active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE services (
  id SERIAL PRIMARY KEY, hospital_id INT NOT NULL REFERENCES hospitals(id) ON DELETE CASCADE,
  name VARCHAR(120) NOT NULL, description TEXT,
  avg_service_mins INT NOT NULL DEFAULT 10 CHECK (avg_service_mins > 0),
  daily_token_limit INT NOT NULL DEFAULT 100 CHECK (daily_token_limit > 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE, UNIQUE (hospital_id, name));
CREATE TABLE staff_assignments (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  service_id INT NOT NULL REFERENCES services(id) ON DELETE CASCADE, PRIMARY KEY (user_id, service_id));
CREATE TABLE appointments (
  id SERIAL PRIMARY KEY, service_id INT NOT NULL REFERENCES services(id),
  patient_id INT REFERENCES users(id), walkin_name VARCHAR(100), walkin_phone VARCHAR(20),
  appt_type appt_type NOT NULL DEFAULT 'online', appt_date DATE NOT NULL, token_number INT NOT NULL,
  status appt_status NOT NULL DEFAULT 'waiting', created_by INT REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), called_at TIMESTAMPTZ, completed_at TIMESTAMPTZ,
  UNIQUE (service_id, appt_date, token_number),
  CHECK (patient_id IS NOT NULL OR walkin_name IS NOT NULL));
CREATE INDEX idx_appt_queue ON appointments (service_id, appt_date, status, token_number);
CREATE INDEX idx_appt_patient ON appointments (patient_id, appt_date);
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL, message TEXT NOT NULL, is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE INDEX idx_notif_user ON notifications (user_id, is_read, created_at DESC);
