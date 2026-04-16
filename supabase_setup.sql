-- SQL to set up the SecureSphere database schema in Supabase

-- 1. Table for Scam Reports
CREATE TABLE IF NOT EXISTS public.scam_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    scam_type TEXT NOT NULL,
    phone_number TEXT,
    upi_id TEXT,
    description TEXT NOT NULL,
    state TEXT,
    date_occurred TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Table for tracking reported UPI IDs
CREATE TABLE IF NOT EXISTS public.reported_upis (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    upi_id TEXT UNIQUE NOT NULL,
    report_count INTEGER DEFAULT 1,
    last_reported TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Table for Verified Doctors
CREATE TABLE IF NOT EXISTS public.doctors (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    registration_number TEXT NOT NULL,
    specialty TEXT,
    council TEXT,
    state TEXT,
    status TEXT DEFAULT 'Active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.scam_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reported_upis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;

-- Create Policies (Allowing public read/write for demo purposes, 
-- in production you should restrict this to authenticated users)
CREATE POLICY "Allow public insert to scam_reports" ON public.scam_reports FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read from scam_reports" ON public.scam_reports FOR SELECT USING (true);

CREATE POLICY "Allow public read from reported_upis" ON public.reported_upis FOR SELECT USING (true);
CREATE POLICY "Allow public insert/update to reported_upis" ON public.reported_upis FOR ALL USING (true);

CREATE POLICY "Allow public read from doctors" ON public.doctors FOR SELECT USING (true);

-- Insert some sample doctor data
INSERT INTO public.doctors (name, registration_number, specialty, council, state, status)
VALUES 
('Dr. Rajesh Kumar', 'MCI-12345', 'Cardiologist', 'Medical Council of India', 'Delhi', 'Active'),
('Dr. Priya Sharma', 'MCI-67890', 'Pediatrician', 'Medical Council of India', 'Maharashtra', 'Active'),
('Dr. Amit Patel', 'GMC-11223', 'General Physician', 'Gujarat Medical Council', 'Gujarat', 'Active');
