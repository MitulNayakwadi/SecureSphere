import { Router } from 'express';
import { supabase } from '../lib/supabase';

const router = Router();
console.log('Report routes module loaded');

router.post('/report', async (req, res) => {
  const { scam_type, phone_number, upi_id, description, state, date_occurred } = req.body;

  if (!description || description.length < 20) {
    return res.status(400).json({ error: 'Description must be at least 20 characters.' });
  }

  try {
    // 1. Insert report
    const { data: report, error: reportError } = await supabase
      .from('scam_reports')
      .insert([
        { scam_type, phone_number, upi_id, description, state, date_occurred }
      ])
      .select()
      .single();

    if (reportError) throw reportError;

    // 2. If UPI present, upsert to reported_upis
    if (upi_id) {
      const { data: existing } = await supabase
        .from('reported_upis')
        .select('id, report_count')
        .eq('upi_id', upi_id)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('reported_upis')
          .update({ report_count: (existing.report_count || 0) + 1, last_reported: new Date() })
          .eq('id', existing.id);
      } else {
        await supabase
          .from('reported_upis')
          .insert([{ upi_id, report_count: 1 }]);
      }
    }

    const shortId = Math.random().toString(36).substring(2, 8).toUpperCase();
    res.json({ success: true, reportId: `TS-${shortId}` });
  } catch (error) {
    console.error('Report error:', error);
    res.status(500).json({ error: 'Failed to submit report' });
  }
});

const MOCK_REPORTS = [
  {
    id: '1',
    scam_type: 'UPI FRAUD',
    state: 'Maharashtra',
    description: 'Received a fake QR code for electricity bill payment.',
    created_at: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: '2',
    scam_type: 'JOB SCAM',
    state: 'Delhi',
    description: 'Offered a part-time job on WhatsApp requiring initial deposit.',
    created_at: new Date(Date.now() - 7200000).toISOString()
  },
  {
    id: '3',
    scam_type: 'KYC UPDATE',
    state: 'Karnataka',
    description: 'Caller claiming to be from bank asking for OTP for KYC.',
    created_at: new Date(Date.now() - 86400000).toISOString()
  },
  {
    id: '4',
    scam_type: 'COURIER SCAM',
    state: 'Tamil Nadu',
    description: 'Fake FedEx call claiming illegal package found in my name.',
    created_at: new Date(Date.now() - 172800000).toISOString()
  }
];

router.get('/reports', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('scam_reports')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) throw error;
    res.json(data || []);
  } catch (error) {
    console.error('Fetch reports error:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

export default router;
