export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'AI is not configured yet' });
  let messages = req.body?.messages;
  if (typeof req.body === 'string') {
    try { messages = JSON.parse(req.body).messages; } catch { messages = null; }
  }
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 8 || messages.some(m => !['user','assistant'].includes(m?.role) || typeof m?.content !== 'string' || m.content.length > 1000)) {
    return res.status(400).json({ error: 'Invalid messages' });
  }
  const instructions = `คุณคือผู้ช่วยลูกค้าของ NUAN Coconut & Avocado Soap ตอบเป็นภาษาไทย สุภาพ กระชับ และยึดข้อมูลต่อไปนี้เท่านั้น: สบู่ก้อนทำมือสไตล์ Cold Process ปริมาณ 100 กรัม กลิ่นมะพร้าวอ่อนผสมกลิ่นเขียวสด สีเขียวอ่อนครีม; ส่วนผสมตามเอกสารตัวอย่าง: Sodium Cocoate, Sodium Olivate, Aqua, Glycerin, Persea Gratissima (Avocado) Oil, Cocos Nucifera (Coconut) Oil, Shea Butter, Tocopherol, Parfum, CI 75810. วิธีใช้: ถูให้เกิดฟอง นวดเบา ๆ บนผิวเปียกแล้วล้างออก. คำเตือน: ใช้ภายนอกเท่านั้น เลี่ยงดวงตา หยุดใช้หากระคายเคือง; ผู้แพ้มะพร้าวหรืออโวคาโดควรทดสอบก่อนใช้. เอกสารยังไม่ระบุราคา ช่องทางสั่งซื้อ อายุสินค้า หรือข้อมูลผู้ผลิต; อย่าเดาคำตอบเหล่านี้ ให้เชิญลูกค้าใช้แบบฟอร์มติดต่อกลับ. ห้ามวินิจฉัย รักษา หรืออ้างสรรพคุณทางการแพทย์. ระบุอย่างชัดเจนเมื่อไม่มีข้อมูล.`;
  const model = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
  try {
    const upstream = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions }] },
        contents: messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: 350 }
      })
    });
    const data = await upstream.json();
    if (!upstream.ok) { console.error('Gemini API request failed', { status: upstream.status, code: data?.error?.status || null }); return res.status(502).json({ error: 'AI service error' }); }
    const reply = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!reply) return res.status(502).json({ error: 'No AI reply' });
    return res.status(200).json({ reply });
  } catch { return res.status(502).json({ error: 'AI service unavailable' }); }
}


