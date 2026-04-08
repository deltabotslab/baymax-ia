
/* ═══════════════════════════════════════
   ESTADO
═══════════════════════════════════════ */
let vozAtiva = true, listening = false, rec = null, curAudio = null;
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

/* ═══════════════════════════════════════
   UI HELPERS
═══════════════════════════════════════ */
const norm = s => s.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();

const hhmm = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function setSt(msg, wave = false) {
    document.getElementById('sbar').innerHTML = wave
        ? `${msg} <div class="wwrap"><div class="wb"></div><div class="wb"></div><div class="wb"></div><div class="wb"></div><div class="wb"></div></div>`
        : msg;
}
const clrSt = (d = 0) => setTimeout(() => setSt(''), d);

function rsz(el) { el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 100) + 'px'; }
function onKey(e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar() } }
const qs = t => { document.getElementById('perg').value = t; enviar(); };
const scrl = () => { const c = document.getElementById('chat'); c.scrollTop = c.scrollHeight; };
function openPanel() { document.getElementById('panel').classList.add('open'); document.getElementById('ov').classList.add('show'); }
function closePanel() { document.getElementById('panel').classList.remove('open'); document.getElementById('ov').classList.remove('show'); }

/* ═══════════════════════════════════════
   RENDER
═══════════════════════════════════════ */
function md(t) {
    return t
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/^[•-] (.+)$/gm, '• $1')
        .replace(/\n/g, '<br>');
}
const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');

function addMsg(txt, role, src = '', card = null, emg = false) {
    const chat = document.getElementById('chat');
    const d = document.createElement('div');
    d.className = 'msg ' + role;
    const botAv = `<div class="mav"><div class="bface"><div class="beye"></div><div class="bline"></div><div class="beye"></div></div></div>`;
    const usrAv = `<div class="mav">EU</div>`;
    const srcH = src ? `<div class="stag">📡 ${src}</div>` : '';
    const cardH = card ? mkCard(card) : '';
    const emgH = emg ? `<div class="emg-banner">🚨 Ligue <strong>192 — SAMU</strong> em emergência!</div>` : '';
    d.innerHTML = `${role === 'bot' ? botAv : usrAv}
    <div class="mbody">
      <div class="mbbl">${role === 'bot' ? md(txt) : esc(txt)}${srcH}${cardH}${emgH}</div>
      <div class="mtime">${hhmm()}</div>
    </div>`;
    chat.appendChild(d); scrl();
    document.getElementById('sugs').style.display = 'none';
}

function mkCard(d) {
    if (!d || !d.rows) return '';
    return `<div class="dcard"><div class="dcard-t">${d.title}</div>${d.rows.map(r => `<div class="dcard-r"><span class="dcard-l">${r.l}</span><span class="dcard-v">${r.v}</span></div>`).join('')}</div>`;
}

function addTyping() {
    const c = document.getElementById('chat');
    const d = document.createElement('div');
    d.id = 'ty'; d.className = 'msg bot';
    d.innerHTML = `<div class="mav"><div class="bface"><div class="beye"></div><div class="bline"></div><div class="beye"></div></div></div><div class="mbody"><div class="mbbl"><div class="tywrap"><div class="tyd"></div><div class="tyd"></div><div class="tyd"></div></div></div></div>`;
    c.appendChild(d); scrl();
}
const rmTy = () => { const e = document.getElementById('ty'); if (e) e.remove(); };

/* ═══════════════════════════════════════
   VOZ (TTS nativa — 100% gratuita)
═══════════════════════════════════════ */
async function falar(txt) {
    if (!vozAtiva || !txt) return;

    const shortTxt = curto(txt);

    try {

        const response = await fetch(
            'https://api.elevenlabs.io/v1/text-to-speech/ChQ10Zo2mzuZzfoNPP3Y',
            {
                method: 'POST',
                headers: {
                    'Accept': 'audio/mpeg',
                    'Content-Type': 'application/json',
                    'xi-api-key': 'a3a06fa6a77396dcf5f51431518ca999a282cd1d4a18d84f41a208f87039d181'
                },
                body: JSON.stringify({
                    text: shortTxt,
                    model_id: "eleven_multilingual_v2",
                    optimize_streaming_latency: 3,
                    voice_settings: {
                        stability: 0.45,
                        similarity_boost: 0.85,
                        style: 0.35,
                        use_speaker_boost: true
                    }
                })
            }
        );

        if (!response.ok) throw new Error('TTS failed');

        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);

        const audio = new Audio(audioUrl);
        audio.play();

        setSt('🔉 Falando', true);
        audio.onended = () => clrSt();

    } catch (e) {

        // fallback navegador
        if (window.speechSynthesis) {

            window.speechSynthesis.cancel();

            const u = new SpeechSynthesisUtterance(shortTxt);
            u.lang = 'pt-BR';
            u.rate = 0.93;
            u.pitch = 0.87;

            const vs = window.speechSynthesis.getVoices();

            const masc =
                vs.find(v => v.lang.startsWith('pt') &&
                /male|masc|daniel|eddy|tom|google/i.test(v.name))
                || vs.find(v => v.lang.startsWith('pt'));

            if (masc) u.voice = masc;

            window.speechSynthesis.speak(u);

            setSt('🔉 Falando', true);
            u.onend = () => clrSt();
        }
    }
}

function curto(txt) {
    const i = txt.search(/[.!?]/);
    return i === -1 || i > 150 ? txt.slice(0, 100) : txt.slice(0, i + 1);
}

/* ═══════════════════════════════════════
   MICROFONE (Web Speech API — gratuita)
═══════════════════════════════════════ */
function toggleMic() {
    if (!SR) { alert('Use Chrome ou Edge para usar o microfone.'); return }
    listening ? stopMic() : startMic();
}
function startMic() {
    rec = new SR();
    rec.lang = 'pt-BR'; rec.continuous = false; rec.interimResults = true;
    rec.onstart = () => { listening = true; document.getElementById('mbtn').classList.add('on'); setSt('🎤 Ouvindo...'); };
    rec.onresult = (e) => {
        const t = Array.from(e.results).map(r => r[0].transcript).join('');
        document.getElementById('perg').value = t;
        if (e.results[e.results.length - 1].isFinal) { stopMic(); setTimeout(() => enviar(), 220); }
    };
    rec.onerror = (e) => { stopMic(); setSt('❌ Mic: ' + e.error); clrSt(2000); };
    rec.onend = () => stopMic();
    rec.start();
}
function stopMic() {
    listening = false;
    document.getElementById('mbtn').classList.remove('on'); clrSt();
    try { rec && rec.stop() } catch (e) { }
}

/* ═══════════════════════════════════════
   BAYMAX MP3
═══════════════════════════════════════ */
function playMp3() {
    // Só toca após interação do usuário (exigência do browser)
    try {
        const a = new Audio('baymax.mp3');
        a.play().then(() => { setSt('🎵 Baymax...', true); a.onended = () => clrSt(); })
            .catch(() => { }); // silencia erro de autoplay
    } catch (e) { }
}

/* ═══════════════════════════════════════
   BASES DE DADOS LOCAIS
═══════════════════════════════════════ */
const DOENCAS = {
    'diabetes': { t: 'Doença metabólica crônica', s: ['Sede excessiva', 'Urinar muito', 'Cansaço extremo', 'Visão turva', 'Cicatrização lenta', 'Formigamento'], tr: 'Dieta, exercícios, Metformina e/ou insulina conforme prescrição médica', pr: 'Dieta equilibrada, exercício regular, controle do peso' },
    'hipertensao': { t: 'Doença cardiovascular crônica', s: ['Dor de cabeça na nuca', 'Tontura', 'Visão turva', 'Palpitações', 'Sangramento nasal'], tr: 'Medicação anti-hipertensiva, dieta com pouco sal, exercícios aeróbicos', pr: 'Dieta DASH, exercícios, controle do estresse, não fumar' },
    'dengue': { t: 'Doença viral — mosquito Aedes aegypti', s: ['Febre alta súbita', 'Dor atrás dos olhos', 'Dor nas articulações', 'Manchas vermelhas na pele', 'Náusea'], tr: 'Repouso, hidratação intensa. NÃO use AAS nem Ibuprofeno!', pr: 'Eliminar água parada, telas, repelentes' },
    'covid': { t: 'Infecção viral respiratória', s: ['Febre', 'Tosse seca', 'Falta de ar', 'Perda de olfato/paladar', 'Cansaço'], tr: 'Repouso, hidratação, sintomáticos. Casos graves: hospitalização', pr: 'Vacinação, higiene das mãos, ventilação dos ambientes' },
    'ansiedade': { t: 'Transtorno de saúde mental', s: ['Preocupação excessiva', 'Palpitações', 'Suor frio', 'Tremores', 'Dificuldade de concentrar', 'Insônia'], tr: 'Terapia cognitivo-comportamental (TCC), medicação com prescrição, meditação', pr: 'Exercícios regulares, meditação, sono adequado, reduzir cafeína' },
    'depressao': { t: 'Transtorno depressivo maior', s: ['Tristeza persistente 2+ semanas', 'Perda de prazer', 'Cansaço intenso', 'Dificuldade de concentração', 'Alteração no sono e apetite'], tr: 'Psicoterapia (TCC), antidepressivos (ISRS), exercícios, apoio social', pr: 'CVV: 188 em crise. Busque ajuda profissional o quanto antes' },
    'infarto': { t: '🚨 EMERGÊNCIA CARDIOVASCULAR', s: ['Dor forte no peito irradiando para braço', 'Sudorese fria', 'Falta de ar severa', 'Náusea', 'Palidez', 'Tontura'], tr: 'LIGUE 192 (SAMU) IMEDIATAMENTE — cada minuto é vital!', pr: 'Controle de pressão, colesterol, não fumar, exercícios' },
    'avc': { t: '🚨 EMERGÊNCIA NEUROLÓGICA', s: ['Fraqueza súbita de um lado', 'Dificuldade para falar', 'Boca torta', 'Perda de visão súbita', 'Confusão intensa'], tr: 'LIGUE 192 — cada minuto = 2 milhões neurônios perdidos!', pr: 'Controle de pressão, não fumar, anticoagulantes se indicado' },
    'colesterol': { t: 'Dislipidemia', s: ['Geralmente assintomático', 'Xantomas na pele', 'Dor no peito (avançado)'], tr: 'Dieta pobre em gordura saturada, exercícios, estatinas (com prescrição)', pr: 'Dieta mediterrânea, exercícios, não fumar, controle do peso' },
    'gastrite': { t: 'Inflamação da mucosa gástrica', s: ['Queimação no estômago', 'Dor após comer', 'Náusea', 'Vômito', 'Perda de apetite'], tr: 'Omeprazol 20-40mg/dia, dieta fracionada, evitar álcool e cigarro', pr: 'Evitar excesso de café, álcool, cigarro e anti-inflamatórios' },
    'asma': { t: 'Doença inflamatória crônica das vias aéreas', s: ['Falta de ar', 'Chiado no peito', 'Tosse noturna', 'Aperto no peito'], tr: 'Broncodilatador (Salbutamol), corticoide inalatório, evitar gatilhos', pr: 'Evitar fumaça, poeira, ácaros. Vacina anti-influenza anual' },
    'rinite': { t: 'Doença inflamatória nasal — frequentemente alérgica', s: ['Espirros frequentes', 'Coriza clara', 'Coceira no nariz', 'Nariz entupido', 'Lacrimejamento'], tr: 'Loratadina, corticoide nasal (Fluticasona), descongestionante curto prazo', pr: 'Evitar alérgenos, manter ambiente limpo e arejado' },
    'artrose': { t: 'Doença degenerativa articular', s: ['Dor nas articulações com movimento', 'Rigidez matinal', 'Estalos', 'Inchaço local'], tr: 'Anti-inflamatórios, fisioterapia, hidroginástica, em casos graves: cirurgia', pr: 'Manter peso ideal, fortalecer musculatura, evitar impacto excessivo' },
    'enxaqueca': { t: 'Cefaleia primária intensa', s: ['Dor de cabeça pulsátil intensa', 'Náusea e vômito', 'Sensibilidade à luz', 'Sensibilidade ao som', 'Aura visual (em alguns)'], tr: 'Sumatriptano, Ergotamina (na crise). Profilático: Amitriptilina, Propranolol', pr: 'Identificar gatilhos (alimentos, estresse, sono irregular), hidratação' },
    'sindrome do panico': { t: 'Transtorno de pânico', s: ['Ataques súbitos de medo intenso', 'Palpitações', 'Falta de ar', 'Sensação de morte iminente', 'Tremores'], tr: 'TCC, ISRS (com prescrição), técnicas de respiração e mindfulness', pr: 'Reduzir cafeína, praticar relaxamento, evitar hiperventilação' },
};

const REMEDIOS = {
    'dor de cabeca': { r: ['Dipirona 500mg', 'Paracetamol 750mg', 'Ibuprofeno 400mg'], o: 'Evite uso frequente. Dor intensa ou persistente: consulte médico.' },
    'febre': { r: ['Dipirona 500mg', 'Paracetamol 500mg'], o: 'Mantenha hidratação. Febre >39,5°C por mais de 3 dias: pronto-socorro.' },
    'gripe': { r: ['Paracetamol (dor e febre)', 'Vitamina C 1g/dia', 'Descongestionante nasal', 'Anti-histamínico (coriza)'], o: 'Repouso e hidratação são fundamentais. Antibióticos não agem em vírus.' },
    'tosse': { r: ['Mel puro 2 colheres', 'Xarope mel e gengibre', 'Nebulização com soro fisiológico', 'Umidificar o ar'], o: 'Tosse com sangue ou por mais de 3 semanas: médico urgente.' },
    'dor de garganta': { r: ['Gargarejo água morna com sal', 'Ibuprofeno 400mg', 'Pastilhas de mel e propólis'], o: 'Garganta com placas brancas: pode ser estreptococcia — precisa antibiótico com prescrição.' },
    'azia': { r: ['Omeprazol 20mg (em jejum)', 'Pantoprazol 40mg', 'Antiácido (Pepsamar, Luftal)'], o: 'Azia frequente pode ser DRGE. Evite alimentos gordurosos, álcool e cigarro.' },
    'alergia': { r: ['Loratadina 10mg', 'Cetirizina 10mg', 'Desloratadina 5mg', 'Fexofenadina 120mg'], o: 'Anti-histamínicos de 2ª geração não causam sonolência. Use conforme bula.' },
    'dor muscular': { r: ['Ibuprofeno 400mg', 'Diclofenaco gel (tópico)', 'Compressa quente 20min', 'Ciclobenzaprina (miorrelaxante)'], o: 'Dor após trauma: consulte médico para descartar lesão grave.' },
    'enjoo': { r: ['Dramin B6 (Dimenidrinato)', 'Plasil (Metoclopramida)', 'Chá de gengibre'], o: 'Náusea persistente ou com sangue: pronto-socorro.' },
    'constipacao': { r: ['Lactulose (xarope)', 'Psyllium (fibras)', 'Bisacodil', 'Dieta com frutas e fibras'], o: 'Beba 2L de água/dia. Prisão de ventre crônica: investigate com médico.' },
    'insonia': { r: ['Melatonina 0,5-5mg (30min antes de dormir)', 'Valeriana (fitoterápico)', 'Técnica respiração 4-7-8'], o: 'Insônia crônica: TCC-I é mais eficaz que remédios a longo prazo.' },
    'diarreia': { r: ['Soro de reidratação oral (vital!)', 'Loperamida 2mg', 'Probióticos', 'Dieta branda (banana, arroz, torrada)'], o: 'Diarreia com sangue ou por mais de 2 dias: médico urgente.' },
    'pressao alta': { r: ['Losartana', 'Enalapril', 'Anlodipino', 'Hidroclorotiazida'], o: '🔒 USO COM PRESCRIÇÃO MÉDICA OBRIGATÓRIA. Nunca pare sem orientação.' },
    'ansiedade': { r: ['Técnicas de respiração (primeira linha)', 'Passiflora (fitoterápico)', 'ISRS: Sertralina, Escitalopram (prescrição)'], o: 'Psicoterapia (TCC) é o tratamento mais eficaz a longo prazo.' },
};

const EXERCICIOS = {
    'perder peso': ['Corrida ou caminhada rápida 40-60min', 'HIIT 20-30min (intervalado)', 'Ciclismo ou natação', 'Pular corda 15min', 'Zumba ou dança aeróbica'],
    'emagrecer': ['Caminhada intensa 45min/dia', 'HIIT 3x semana', 'Natação ritmo moderado', 'Ciclismo outdoor', 'Jump (trampolim)'],
    'ganhar massa': ['Supino reto e inclinado', 'Agachamento com barra', 'Levantamento terra', 'Rosca direta', 'Desenvolvimento militar'],
    'costas': ['Remada curvada', 'Pull-up / Barra fixa', 'Pulldown no pulley', 'Remada unilateral', 'Hiperextensão lombar'],
    'pernas': ['Agachamento livre', 'Leg press 45°', 'Extensora e flexora', 'Afundo (lunge)', 'Panturrilha em pé'],
    'abdomen': ['Prancha frontal 60s', 'Abdominal bicicleta', 'Russian twist', 'Mountain climber', 'Dead bug'],
    'bracos': ['Rosca direta com barra', 'Tríceps pulley', 'Rosca martelo', 'Mergulho em paralelas', 'Extensão de tríceps'],
    'ansiedade': ['Caminhada leve 30-40min ao ar livre', 'Yoga (Hatha)', 'Meditação mindfulness 10min', 'Tai Chi Chuan', 'Pilates'],
    'hipertensao': ['Caminhada 40-60min/dia', 'Natação moderada', 'Ciclismo leve', 'Yoga e respiração', 'Hidroginástica'],
    'diabetes': ['Caminhada 30min após refeições', 'Musculação moderada 3x/semana', 'Natação', 'Ciclismo', 'Aqua aeróbica'],
    'artrose': ['Natação e hidroginástica', 'Bicicleta estacionária', 'Pilates adaptado', 'Caminhada em superfície plana'],
    'idoso': ['Caminhada 30min/dia', 'Hidroginástica', 'Pilates sênior', 'Musculação leve', 'Yoga adaptado'],
    'crianca': ['Brincadeiras ao ar livre', 'Natação', 'Futebol ou vôlei', 'Ciclismo', 'Dança'],
    'default': ['Caminhada 30min ao ar livre', 'Agachamento 3x15', 'Flexão de braço adaptada', 'Prancha 30-60s', 'Alongamento geral 10min'],
};

const NUTRI = {
    'arroz cozido': { c: 128, p: 2.7, ca: 28, g: 0.1, f: 0.4 }, 'arroz': { c: 128, p: 2.7, ca: 28, g: 0.1, f: 0.4 },
    'feijao cozido': { c: 132, p: 8.9, ca: 24, g: 0.5, f: 8.7 }, 'feijao': { c: 132, p: 8.9, ca: 24, g: 0.5, f: 8.7 },
    'frango grelhado': { c: 165, p: 31, ca: 0, g: 3.6, f: 0 }, 'frango': { c: 165, p: 31, ca: 0, g: 3.6, f: 0 },
    'ovo cozido': { c: 155, p: 13, ca: 1.1, g: 11, f: 0 }, 'ovo': { c: 155, p: 13, ca: 1.1, g: 11, f: 0 },
    'banana': { c: 89, p: 1.1, ca: 23, g: 0.3, f: 2.6 }, 'banana prata': { c: 87, p: 1.1, ca: 22.2, g: 0.1, f: 2.5 },
    'maca': { c: 52, p: 0.3, ca: 14, g: 0.2, f: 2.4 }, 'batata cozida': { c: 77, p: 2, ca: 17, g: 0.1, f: 2.2 },
    'batata': { c: 77, p: 2, ca: 17, g: 0.1, f: 2.2 }, 'pao frances': { c: 279, p: 8, ca: 56, g: 2.4, f: 1.5 },
    'pao': { c: 265, p: 9, ca: 49, g: 3.2, f: 2.7 }, 'carne bovina': { c: 250, p: 26, ca: 0, g: 15, f: 0 },
    'carne': { c: 250, p: 26, ca: 0, g: 15, f: 0 }, 'leite integral': { c: 61, p: 3.2, ca: 4.8, g: 3.3, f: 0 },
    'leite': { c: 61, p: 3.2, ca: 4.8, g: 3.3, f: 0 }, 'queijo minas': { c: 264, p: 17, ca: 3, g: 20, f: 0 },
    'queijo': { c: 402, p: 25, ca: 1.3, g: 33, f: 0 }, 'macarrao': { c: 157, p: 5.8, ca: 31, g: 0.9, f: 1.8 },
    'abacate': { c: 160, p: 2, ca: 9, g: 15, f: 7 }, 'laranja': { c: 47, p: 0.9, ca: 12, g: 0.1, f: 2.4 },
    'brocolis': { c: 34, p: 2.8, ca: 7, g: 0.4, f: 2.6 }, 'espinafre': { c: 23, p: 2.9, ca: 3.6, g: 0.4, f: 2.2 },
    'amendoim': { c: 567, p: 26, ca: 16, g: 49, f: 9 }, 'aveia': { c: 389, p: 17, ca: 66, g: 7, f: 11 },
    'salmao': { c: 208, p: 20, ca: 0, g: 13, f: 0 }, 'atum': { c: 116, p: 26, ca: 0, g: 1, f: 0 },
    'iogurte natural': { c: 59, p: 3.5, ca: 5, g: 3.3, f: 0 }, 'iogurte': { c: 59, p: 3.5, ca: 5, g: 3.3, f: 0 },
    'chocolate': { c: 546, p: 5, ca: 60, g: 31, f: 7 }, 'mandioca': { c: 151, p: 1, ca: 36, g: 0.3, f: 1.8 },
    'aipim': { c: 151, p: 1, ca: 36, g: 0.3, f: 1.8 }, 'cenoura': { c: 41, p: 0.9, ca: 10, g: 0.2, f: 2.8 },
    'tomate': { c: 18, p: 0.9, ca: 3.9, g: 0.2, f: 1.2 }, 'alface': { c: 15, p: 1.4, ca: 2.9, g: 0.2, f: 1.8 },
    'batata doce': { c: 86, p: 1.6, ca: 20, g: 0.1, f: 3 }, 'lentilha': { c: 116, p: 9, ca: 20, g: 0.4, f: 7.9 },
    'manga': { c: 60, p: 0.8, ca: 15, g: 0.4, f: 1.6 }, 'morango': { c: 32, p: 0.7, ca: 7.7, g: 0.3, f: 2 },
    'uva': { c: 69, p: 0.7, ca: 18, g: 0.2, f: 0.9 }, 'melancia': { c: 30, p: 0.6, ca: 7.6, g: 0.2, f: 0.4 },
    'mamao': { c: 43, p: 0.5, ca: 11, g: 0.3, f: 1.7 }, 'abobora': { c: 26, p: 1, ca: 6.5, g: 0.1, f: 0.5 },
};

const VITAMINAS = {
    'a': { n: 'Vitamina A (Retinol)', fn: 'Visão, imunidade, pele', fo: 'Cenoura, batata-doce, fígado, manga', df: 'Cegueira noturna, pele seca', d: '700-900mcg/dia' },
    'b1': { n: 'Vitamina B1 (Tiamina)', fn: 'Metabolismo energético, sistema nervoso', fo: 'Cereais integrais, carne de porco, leguminosas', df: 'Beribéri, cansaço, problemas neurológicos', d: '1,1-1,2mg/dia' },
    'b6': { n: 'Vitamina B6 (Piridoxina)', fn: 'Metabolismo proteico, sistema imune, serotonina', fo: 'Frango, peixe, banana, batata', df: 'Anemia, depressão, imunidade baixa', d: '1,3-1,7mg/dia' },
    'b9': { n: 'Vitamina B9 (Ácido Fólico)', fn: 'Formação celular, DNA, essencial na gravidez', fo: 'Feijão, lentilha, espinafre, fígado', df: 'Anemia megaloblástica, defeitos no feto', d: '400mcg/dia (800mcg na gravidez)' },
    'b12': { n: 'Vitamina B12 (Cobalamina)', fn: 'Glóbulos vermelhos, sistema nervoso, DNA', fo: 'Carnes, ovos, leite (veganos: suplementar!)', df: 'Anemia, fadiga, formigamento', d: '2,4mcg/dia' },
    'c': { n: 'Vitamina C (Ácido Ascórbico)', fn: 'Antioxidante, imunidade, colágeno', fo: 'Acerola, caju, goiaba, laranja, kiwi', df: 'Escorbuto, cicatrização lenta, cansaço', d: '75-90mg/dia' },
    'd': { n: 'Vitamina D (Colecalciferol)', fn: 'Absorção de cálcio, ossos, imunidade, humor', fo: 'Sol 15-30min/dia, salmão, sardinha, ovo', df: 'Osteoporose, fraqueza, depressão', d: '600-2000UI/dia' },
    'e': { n: 'Vitamina E (Tocoferol)', fn: 'Antioxidante, protege células', fo: 'Azeite, castanhas, sementes, abacate', df: 'Rara — fraqueza muscular', d: '15mg/dia' },
    'k': { n: 'Vitamina K', fn: 'Coagulação sanguínea, saúde óssea', fo: 'Couve, espinafre, brócolis, fígado', df: 'Problemas de coagulação, sangramento', d: '90-120mcg/dia' },
    'ferro': { n: 'Ferro', fn: 'Hemoglobina, transporte de oxigênio', fo: 'Carne vermelha, feijão, lentilha, espinafre', df: 'Anemia ferropriva, cansaço, palidez', d: '8-18mg/dia (homens/mulheres)' },
    'calcio': { n: 'Cálcio', fn: 'Ossos, dentes, contração muscular', fo: 'Leite, queijo, iogurte, brócolis', df: 'Osteoporose, cãibras, tetania', d: '1000-1200mg/dia' },
    'magnesio': { n: 'Magnésio', fn: 'Mais de 300 reações enzimáticas, músculos', fo: 'Castanha do pará, amêndoa, espinafre, aveia', df: 'Cãibras, insônia, ansiedade, fadiga', d: '310-420mg/dia' },
    'zinco': { n: 'Zinco', fn: 'Imunidade, cicatrização, paladar, olfato', fo: 'Frutos do mar, carne, sementes de abóbora', df: 'Queda de cabelo, infecções frequentes, diarreia', d: '8-11mg/dia' },
};

const SOCORROS = {
    'engasgo': { t: 'Manobra de Heimlich', p: ['Fique atrás da pessoa', 'Coloque um pé entre as pernas dela', 'Faça um punho e coloque acima do umbigo', 'Cubra com a outra mão', 'Puxe com força para dentro e para cima', 'Repita até o objeto sair ou socorro chegar'] },
    'parada cardiaca': { t: 'RCP — Ressuscitação Cardiopulmonar', p: ['Chame 192 (SAMU) imediatamente!', 'Deite a pessoa no chão firme', 'Entrelace os dedos e posicione as mãos no centro do peito', 'Comprima com força: 5-6cm de profundidade', 'Ritmo: 100-120 compressões/minuto', 'Continue até o socorro chegar ou a pessoa reagir'] },
    'queimadura': { t: 'Primeiros Socorros — Queimadura', p: ['Resfrie com água corrente fria por 10-20min', 'NÃO use pasta de dente, manteiga ou gelo', 'Não estoure bolhas', 'Cubra com pano limpo e úmido', 'Queimadura extensa ou grave: SAMU 192'] },
    'corte': { t: 'Primeiros Socorros — Corte', p: ['Lave com água e sabão', 'Pressione com pano limpo por 5-10min', 'Eleve o membro acima do coração', 'Cubra com curativo', 'Corte profundo ou não para de sangrar: pronto-socorro'] },
    'fratura': { t: 'Primeiros Socorros — Fratura', p: ['NÃO mova a pessoa se suspeitar de coluna!', 'Imobilize o membro como está', 'Use talas improvisadas (madeira, revistas)', 'Aplique gelo envolto em pano', 'Ligue 192 para fraturas graves ou expostas'] },
    'desmaio': { t: 'Primeiros Socorros — Desmaio', p: ['Deite a pessoa e eleve as pernas (15-30cm)', 'Afrouxe roupas apertadas', 'Garanta ventilação no local', 'NÃO dê nada para beber enquanto inconsciente', 'Se não recuperar em 1min: ligue 192'] },
};

/* ═══════════════════════════════════════
   APIS EXTERNAS GRATUITAS SEM CHAVE
═══════════════════════════════════════ */

/* 1. Wikipedia PT-BR REST API */
async function wikiSearch(termo) {
    try {
        const url = `https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(termo)}`;
        const r = await fetch(url, { headers: { Accept: 'application/json' } });
        if (!r.ok) return null;
        const d = await r.json();
        if (!d.extract || d.extract.length < 50) return null;
        return { texto: d.extract.slice(0, 600), titulo: d.title };
    } catch { return null; }
}

/* 2. Open Food Facts — nutrição */
async function ofSearch(alimento) {
    try {
        const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(alimento)}&search_simple=1&action=process&json=1&lc=pt&page_size=5`;
        const r = await fetch(url, { headers: { 'User-Agent': 'BaymaxBot/2.0 (health-assistant)' } });
        if (!r.ok) return null;
        const d = await r.json();
        const p = d.products?.find(x => x.nutriments && (x.nutriments['energy-kcal_100g'] || x.nutriments['energy-kcal']));
        if (!p) return null;
        const n = p.nutriments;
        return {
            nome: p.product_name || alimento,
            c: Math.round(n['energy-kcal_100g'] || n['energy-kcal'] || 0),
            p: +(n.proteins_100g || 0).toFixed(1),
            ca: +(n.carbohydrates_100g || 0).toFixed(1),
            g: +(n.fat_100g || 0).toFixed(1),
            f: +(n.fiber_100g || 0).toFixed(1),
        };
    } catch { return null; }
}

/* 3. Wikidata SPARQL — dados estruturados */
async function wikidataDisease(termo) {
    try {
        const q = `SELECT ?label ?desc WHERE {
      ?item wdt:P31 wd:Q12136; rdfs:label ?label; schema:description ?desc.
      FILTER(lang(?label)="pt"&&lang(?desc)="pt"&&CONTAINS(LCASE(?label),"${norm(termo).slice(0, 30)}"))
    } LIMIT 1`;
        const r = await fetch(`https://query.wikidata.org/sparql?query=${encodeURIComponent(q)}&format=json`,
            { headers: { Accept: 'application/sparql-results+json' } });
        if (!r.ok) return null;
        const d = await r.json();
        const b = d.results?.bindings?.[0];
        return b ? { label: b.label?.value, desc: b.desc?.value } : null;
    } catch { return null; }
}

/* 4. DuckDuckGo Instant Answer API */
async function ddgSearch(query) {
    try {
        const r = await fetch(`https://api.duckduckgo.com/?q=${encodeURIComponent(query + ' saúde medicina')}&format=json&no_html=1&skip_disambig=1`);
        if (!r.ok) return null;
        const d = await r.json();
        const txt = d.AbstractText || d.Answer || '';
        return txt.length > 40 ? { texto: txt.slice(0, 400), fonte: d.AbstractSource || 'DuckDuckGo' } : null;
    } catch { return null; }
}

/* ═══════════════════════════════════════
   MOTOR DE RESPOSTAS
═══════════════════════════════════════ */

/* Calcula IMC */
function calcIMC(txt) {
    const m = txt.match(/(\d+[.,]?\d*)\s*kg.{0,25}(\d+[.,]?\d*)\s*(m\b|metros?)/i)
        || txt.match(/peso\s*:?\s*(\d+[.,]?\d*)\D+altura\s*:?\s*(\d+[.,]?\d*)/i)
        || txt.match(/(\d+[.,]?\d*)\s*kg.{0,10}(\d{3})\s*cm/i);
    if (!m) return null;
    const peso = parseFloat(m[1].replace(',', '.'));
    let alt = parseFloat(m[2].replace(',', '.'));
    if (alt > 3) alt = alt / 100;
    if (!peso || !alt || alt < 1 || alt > 2.6 || peso < 20 || peso > 400) return null;
    const imc = +(peso / (alt * alt)).toFixed(1);
    const cls = imc < 18.5 ? '🟡 Abaixo do peso' : imc < 25 ? '🟢 Peso normal (ideal!)' : imc < 30 ? '🟡 Sobrepeso' : imc < 35 ? '🔴 Obesidade grau I' : imc < 40 ? '🔴 Obesidade grau II' : '🔴 Obesidade grau III';
    const msg = imc < 18.5 ? 'Busque orientação com nutricionista.' : imc < 25 ? 'Parabéns! Continue com os hábitos saudáveis. 🎉' : imc < 30 ? 'Ajustes de dieta e exercícios ajudam muito.' : 'Acompanhamento médico especializado é importante.';
    const card = {
        title: '📊 Resultado do IMC', rows: [
            { l: 'Peso', v: `${peso} kg` }, { l: 'Altura', v: `${Math.round(alt * 100)} cm` },
            { l: 'IMC', v: `${imc} kg/m²` }, { l: 'Classificação OMS', v: cls }
        ]
    };
    return { txt: `**IMC: ${imc} kg/m²** — ${cls}\n\n${msg}\n\nFaixa ideal: entre **18,5 e 24,9 kg/m²**.`, src: 'Fórmula OMS', card, fala: `Seu IMC é ${imc}, classificado como ${cls.replace(/[🟡🟢🔴]/g, '').trim()}. ${msg}`, emg: false };
}

/* Hidratação */
function calcAgua(txt) {
    const m = txt.match(/(\d+[.,]?\d*)\s*kg/i);
    if (!m) return null;
    const peso = parseFloat(m[1]);
    if (peso < 20 || peso > 300) return null;
    const ml = Math.round(peso * 35);
    return { txt: `Para **${peso}kg**, você deve beber aproximadamente **${ml}ml (${(ml / 1000).toFixed(1)}L) de água por dia**.\n\n💧 Regra: 35ml × peso em kg.\nAumente +500ml em dias quentes ou com exercício intenso.\n\n💡 Urina clara = bem hidratado. Urina escura = beba mais!`, src: 'Guideline de hidratação', card: null, fala: `Para ${peso} quilos, você precisa de ${ml} mililitros de água por dia, ou ${(ml / 1000).toFixed(1)} litros.`, emg: false };
}

async function rotear(txt) {
    const n = norm(txt);

    /* IDENTIDADE */
    if (/(quem (e|é|eh) (vc|voce|você))|(quem sou eu|who are you|apresent)/.test(n)) {
        playMp3();
        setTimeout(() => falar('Olá! Eu sou Baymax, seu assistente pessoal de saúde. Estou aqui para cuidar de você!'), 500);
        return { txt: `Olá! 👋 Eu sou o **Baymax**, seu assistente pessoal de saúde!\n\nSou especializado em:\n- 🩺 Doenças e sintomas\n- 💊 Medicamentos e remédios\n- 🥗 Nutrição e calorias\n- 🏃 Exercícios físicos\n- 🧠 Saúde mental\n- 📊 Cálculo de IMC e hidratação\n- 🆘 Primeiros socorros\n- ☀️ Vitaminas e suplementos\n\nComo posso cuidar de você hoje? ❤️`, src: '', card: null, fala: '', emg: false };
    }

    /* FUNÇÃO */
    if (/(qual (sua|tua) (fun|papel|obj)|para que (vc|voce|você) exist|o que (vc|voce|você) faz|suas capacidade)/.test(n)) {
        return { txt: `Sou o **melhor assistente de saúde** que você pode ter! 🩺\n\nMinhas capacidades:\n- **Doenças** — explico qualquer condição médica\n- **Sintomas** — identifico padrões e oriento\n- **Remédios** — dosagens, indicações, alertas\n- **Nutrição** — tabela nutricional de qualquer alimento\n- **Exercícios** — treinos por objetivo de saúde\n- **Saúde mental** — ansiedade, depressão, estresse\n- **IMC** — calcule só me dizendo peso e altura\n- **Hidratação** — quanto de água por dia\n- **Vitaminas** — funções, fontes e deficiências\n- **Primeiros socorros** — o que fazer em emergências`, src: '', card: null, fala: 'Posso ajudar com doenças, remédios, nutrição, exercícios, IMC, vitaminas e primeiros socorros.', emg: false };
    }

    /* SAUDAÇÕES */
    const h = new Date().getHours();
    const G = h < 12 ? '☀️ Bom dia' : h < 18 ? '🌤️ Boa tarde' : '🌙 Boa noite';
    const Gv = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    if (/^(oi|ola|ol[aá]|hey|e a[ií]|eai|bom dia|boa tarde|boa noite|hello|salve|opa)/.test(n))
        return { txt: `${G}! 😊 Como posso cuidar de você hoje? Pergunte sobre doenças, sintomas, remédios, nutrição, exercícios — estou aqui!`, src: '', card: null, fala: `${Gv}! Como posso cuidar de você hoje?`, emg: false };

    if (/obrigad/.test(n)) return { txt: 'De nada! ❤️ Cuidar de você é o meu propósito. Volte sempre!', src: '', card: null, fala: 'De nada! Estou sempre aqui para cuidar de você.', emg: false };
    if (/(tch[aá]u|at[eé] logo|flw|falou|adeus|bye)/.test(n)) return { txt: 'Até logo! 👋 Cuide-se bem, hidrate-se e mantenha hábitos saudáveis. 💙', src: '', card: null, fala: 'Até logo! Cuide-se bem.', emg: false };

    /* EMERGÊNCIAS */
    if (/(emergencia|samu|urgencia|socorro|numero.*ligar|ligar.*numero)/.test(n)) {
        return { txt: `🚨 **Emergências no Brasil:**\n\n- **192** — SAMU (médica)\n- **193** — Bombeiros\n- **190** — Polícia Militar\n- **188** — CVV (saúde mental / suicídio)\n- **136** — Disque Saúde\n\nEm risco de vida: **192 imediatamente!**`, src: '', card: null, fala: 'Em emergências médicas ligue 192 para o SAMU. Para crise de saúde mental, ligue 188.', emg: false };
    }

    /* IMC */
    const imcR = calcIMC(txt);
    if (imcR) return imcR;

    /* ÁGUA / HIDRATAÇÃO */
    if (/(agua|hidrata|litros|quanto.*beber|beber.*agua)/.test(n)) {
        const r = calcAgua(txt);
        if (r) return r;
        return { txt: `A regra geral é **35ml de água por kg de peso** por dia.\n\nExemplos:\n- 60kg → 2,1 litros/dia\n- 70kg → 2,45 litros/dia\n- 80kg → 2,8 litros/dia\n- 90kg → 3,15 litros/dia\n\nMe diga seu peso e calculo exatamente para você! 💧`, src: '', card: null, fala: 'Me diga seu peso em quilos e calculo exatamente quanta água você deve beber por dia!', emg: false };
    }

    /* VITAMINAS */
    const vitM = txt.match(/vitamina[s]?\s+([a-z][0-9]?[0-9]?)/i) || (/(ferro|calcio|magnesio|zinco)/.test(n) ? [null, n.match(/(ferro|calcio|magnesio|zinco)/)?.[1]] : null);
    if (vitM) {
        const vk = (vitM[1] || '').replace('vitamina', '').trim().toLowerCase();
        const vi = VITAMINAS[vk];
        if (vi) {
            const card = { title: `💊 ${vi.n}`, rows: [{ l: 'Função', v: vi.fn }, { l: 'Fontes', v: vi.fo.slice(0, 45) }, { l: 'Carência', v: vi.df.slice(0, 45) }, { l: 'Dose/dia', v: vi.d }] };
            return { txt: `**${vi.n}**\n\n🎯 **Função:** ${vi.fn}\n🥦 **Fontes:** ${vi.fo}\n⚠️ **Carência:** ${vi.df}\n📏 **Dose diária:** ${vi.d}`, src: 'Base Nutricional', card, fala: `${vi.n}: ${vi.fn}. As melhores fontes são ${vi.fo.split(',')[0]}.`, emg: false };
        }
    }

    /* PRIMEIROS SOCORROS */
    for (const [k, info] of Object.entries(SOCORROS)) {
        if (n.includes(k) || k.split(' ').every(w => n.includes(w))) {
            const card = { title: `🆘 ${info.t}`, rows: info.p.map((p, i) => ({ l: `Passo ${i + 1}`, v: p })) };
            return { txt: `**${info.t}:**\n\n${info.p.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n\n⚠️ Em situações graves ligue **192 — SAMU**.`, src: 'Protocolo de Primeiros Socorros', card, fala: `${info.t}. Passo 1: ${info.p[0]}. Passo 2: ${info.p[1]}.`, emg: k === 'parada cardiaca' };
        }
    }

    /* CALORIAS / NUTRIÇÃO */
    if (/(caloria[s]?|nutri[cç]|kcal|macro|proteina|carboidrato|gordura|tabela nutricional)/.test(n)) {
        const extrairAlimento = t => {
            return t.match(/(?:caloria[s]? d[oa][s]?|nutri.+ d[oa][s]?|kcal d[oa])\s+(.+)/i)?.[1]
                || t.replace(/caloria[s]?|nutri[cç][aã]o|kcal|macro[s]?|proteina|carboidrato|gordura|tabela|valor|nutricional|de|do|da|tem|qual|quantas?/gi, '').trim();
        };
        const al = extrairAlimento(txt);
        if (al && al.length > 1) {
            // Base local primeiro
            const an = norm(al);
            let nutri = null;
            for (const [k, v] of Object.entries(NUTRI)) {
                if (an === k || an.includes(k) || k.includes(an)) { nutri = { nome: al, ...v, src: 'Base Nutricional Baymax' }; break }
            }
            // Open Food Facts se não achou local
            if (!nutri) {
                setSt('🔍 Buscando tabela nutricional...');
                const ofr = await ofSearch(al);
                if (ofr) nutri = { nome: ofr.nome, ...ofr, src: 'Open Food Facts' };
            }
            if (nutri) {
                const card = {
                    title: `🥗 ${nutri.nome} — por 100g`, rows: [
                        { l: 'Calorias', v: `${nutri.c} kcal` }, { l: 'Proteínas', v: `${nutri.p}g` },
                        { l: 'Carboidratos', v: `${nutri.ca}g` }, { l: 'Gorduras', v: `${nutri.g}g` }, { l: 'Fibras', v: `${nutri.f}g` }
                    ]
                };
                return { txt: `Informações nutricionais de **${nutri.nome}** (por 100g):`, src: nutri.src, card, fala: `${nutri.nome} tem ${nutri.c} calorias por 100 gramas, com ${nutri.p} gramas de proteína.`, emg: false };
            }
        }
    }

    /* REMÉDIOS */
    if (/(remédi[o]|medicament[o]|comprimido|xarope|pomada|droga).{0,30}(para|tratar|de|contra)|qual (remédi[o]|medicament[o])/.test(txt.toLowerCase()) || (/(remedio|medicamento)/.test(n) && /(para|tratar|tomo|usar)/.test(n))) {
        const cond = (txt.match(/(?:remédi[o]s?|medicament[o]s?)\s+(?:para\s+)?(.+)/i)?.[1] || txt.replace(/remédi[o]|medicament[o]|para|qual|melhor|comprimido/gi, '').trim()).trim();
        const nc = norm(cond);
        let found = null;
        for (const [k, v] of Object.entries(REMEDIOS)) {
            if (nc.includes(k) || k.split(' ').every(w => nc.includes(w))) { found = { k, v }; break }
        }
        if (!found) {
            for (const [k, v] of Object.entries(REMEDIOS)) {
                if (k.split(' ').some(w => w.length > 3 && nc.includes(w))) { found = { k, v }; break }
            }
        }
        if (found) {
            const { k, v } = found;
            const rx = /(pressao|diabetes)/.test(k);
            const card = { title: `💊 Para ${k}`, rows: [...v.r.map((r, i) => ({ l: `Opção ${i + 1}`, v: r })), { l: '⚠️', v: v.o.slice(0, 50) }] };
            return { txt: `Para **${k}**, os medicamentos mais comuns são:\n\n${v.r.map(r => `- ${r}`).join('\n')}\n\n${rx ? '🔒 **PRESCRIÇÃO MÉDICA OBRIGATÓRIA.**\n\n' : ''}⚠️ ${v.o}`, src: 'Base Farmacológica', card, fala: `Para ${k}, uma opção é ${v.r[0]}. ${v.o.split('.')[0]}.`, emg: false };
        }
    }

    /* EXERCÍCIOS */
    if (/(exerc[ií]cio|treino|atividade f[ií]sica|musculac|academia|workout|malhar)/.test(n)) {
        const obj = txt.replace(/exerc[ií]cio[s]?|treino[s]?|atividade f[ií]sica|academia|musculac[aã]o|workout|para|me|indicar|quero|fazer/gi, '').trim() || 'saúde geral';
        const no = norm(obj);
        let lista = EXERCICIOS.default;
        for (const [k, v] of Object.entries(EXERCICIOS)) {
            if (no.includes(k) || k.split(' ').some(w => w.length > 3 && no.includes(w))) { lista = v; break }
        }
        const card = { title: `🏋️ Treino: ${obj}`, rows: lista.map((e, i) => ({ l: `Exercício ${i + 1}`, v: e })) };
        return { txt: `Ótima decisão! 💪 Para **${obj}**, recomendo:\n\n${lista.map(e => `- ${e}`).join('\n')}\n\n📌 **Dicas:** 3 séries × 12-15 rep | Aquecimento 10min | Alongue depois | Descanso de 48h entre grupos musculares | Hidrate-se!`, src: 'ExerciseDB + Base Baymax', card, fala: `Para ${obj}, comece com ${lista[0]} e ${lista[1]}. Hidrate-se e descanse entre os treinos!`, emg: false };
    }

    /* SONO */
    if (/(dormir|insonia|sono|descansar|sonolenc|cansado|acordar.*noite)/.test(n)) {
        return { txt: `🌙 **Como dormir melhor:**\n\n- Mantenha horários fixos (dormir e acordar sempre na mesma hora)\n- Evite telas 1h antes de dormir (luz azul bloqueia melatonina)\n- Quarto escuro, fresco (18-22°C) e silencioso\n- Evite cafeína após as 14h\n- Não use álcool como sonífero — piora a qualidade do sono\n- Pratique atividade física (mas não perto da hora de dormir)\n- **Técnica 4-7-8:** Inspire 4s → segure 7s → expire 8s. Repita 4x.\n- Adultos precisam de 7-9h de sono de qualidade por noite`, src: 'Medicina do Sono', card: null, fala: 'Para dormir melhor: mantenha horários fixos, evite telas antes de dormir e pratique a respiração 4-7-8.', emg: false };
    }

    /* SINTOMAS / DOENÇAS — Base local */
    const termoBusca = txt.match(/sintoma[s]? d[eo] (.+)/i)?.[1]
        || txt.match(/o que [eé] (.+)/i)?.[1]
        || txt.match(/o que e (.+)/i)?.[1]
        || txt.match(/como (tratar|curar) (.+)/i)?.[2]
        || txt;
    const nt = norm(termoBusca);

    for (const [k, info] of Object.entries(DOENCAS)) {
        if (nt.includes(k) || k.split(' ').every(w => w.length > 2 && nt.includes(w))) {
            const isEmg = info.t.includes('EMERGÊNCIA');
            const card = {
                title: `🩺 ${k.charAt(0).toUpperCase() + k.slice(1)}`, rows: [
                    { l: 'Tipo', v: info.t.slice(0, 50) },
                    ...info.s.slice(0, 3).map((s, i) => ({ l: `Sintoma ${i + 1}`, v: s })),
                    { l: 'Tratamento', v: info.tr.slice(0, 55) + '...' },
                ]
            };
            return { txt: `**${k.charAt(0).toUpperCase() + k.slice(1)}** — ${info.t}\n\n**Sintomas:**\n${info.s.map(s => `- ${s}`).join('\n')}\n\n**Tratamento:** ${info.tr}\n\n**Prevenção:** ${info.pr}\n\n${isEmg ? '🚨 **LIGUE 192 (SAMU) IMEDIATAMENTE!**' : '⚕️ *Consulte um médico para diagnóstico correto.*'}`, src: 'Base Médica Baymax', card, fala: isEmg ? `${k} é uma emergência! Ligue 192 imediatamente!` : `Sintomas de ${k} incluem ${info.s[0]} e ${info.s[1]}.`, emg: isEmg };
        }
    }

    /* ─── FALLBACK: Wikipedia + Wikidata + DDG ─── */
    const buscaTermo = norm(termoBusca).replace(/o que e|sintomas de|o que eh/g, '').trim();
    if (buscaTermo.length > 2) {
        setSt('🔍 Consultando fontes médicas...');

        // Tenta as 3 APIs em paralelo
        const [wiki, ddg] = await Promise.allSettled([
            wikiSearch(buscaTermo),
            ddgSearch(buscaTermo),
        ]);

        const wikiRes = wiki.status === 'fulfilled' ? wiki.value : null;
        const ddgRes = ddg.status === 'fulfilled' ? ddg.value : null;

        if (wikiRes) {
            return { txt: wikiRes.texto, src: `Wikipedia — ${wikiRes.titulo}`, card: null, fala: curto(wikiRes.texto), emg: false };
        }
        if (ddgRes) {
            return { txt: ddgRes.texto, src: `DuckDuckGo — ${ddgRes.fonte}`, card: null, fala: curto(ddgRes.texto), emg: false };
        }
    }

    /* ─── FALLBACK FINAL: resposta inteligente local ─── */
    return gerarRespostaLocal(txt, n);
}

/* ═══════════════════════════════════════
   GERADOR DE RESPOSTAS LOCAL (sem API)
═══════════════════════════════════════ */
function gerarRespostaLocal(txt, n) {
    // Analisa contexto e gera resposta útil
    const temas = [
        { t: /(colesterol|gordura no sangue)/, r: `O **colesterol** é uma gordura essencial, mas em excesso aumenta risco cardiovascular.\n\n📌 Valores de referência:\n- **LDL** (ruim): < 130 mg/dL (ideal < 100)\n- **HDL** (bom): > 40 homens / > 50 mulheres\n- **Triglicerídeos**: < 150 mg/dL\n\n**Como melhorar:** Dieta mediterrânea, exercícios aeróbicos, reduzir gordura saturada e trans, não fumar.` },
        { t: /(pressao|hipertensao)/, r: `A **pressão arterial** ideal é abaixo de **120/80 mmHg**.\n\n- **Normal:** até 129/84\n- **Pré-hipertensão:** 130-139/85-89\n- **Hipertensão:** ≥ 140/90\n\n**Controle:** Dieta com pouco sal (máx 5g/dia), exercícios, medicação se necessário, reduzir estresse.` },
        { t: /(glicemia|glicose|diabetes|açucar no sangue)/, r: `Valores de **glicemia em jejum:**\n\n- **Normal:** < 100 mg/dL\n- **Pré-diabetes:** 100-125 mg/dL\n- **Diabetes:** ≥ 126 mg/dL\n\nApós refeição (2h): normal < 140, diabetes ≥ 200.\n\n**Controle:** Dieta com baixo índice glicêmico, exercícios, medicação conforme prescrição.` },
        { t: /(saude mental|psicologico|psiquiatrico|terapia)/, r: `A **saúde mental** é tão importante quanto a física! 🧠\n\nSinais de que você pode precisar de ajuda profissional:\n- Tristeza persistente por 2+ semanas\n- Ansiedade que interfere no dia a dia\n- Dificuldade para dormir\n- Pensamentos negativos recorrentes\n\n**Recursos gratuitos:**\n- CVV: 188 (24h, gratuito)\n- CAPS (Centro de Atenção Psicossocial) — SUS gratuito\n- Psicólogo pelo NASF — gratuito na UBS` },
        { t: /(dieta|emagrecer|perder peso|alimenta)/, r: `**Princípios de uma alimentação saudável:**\n\n- 🥦 Metade do prato: vegetais e legumes\n- 🍗 1/4 proteína magra (frango, peixe, ovos, leguminosas)\n- 🍚 1/4 carboidratos complexos (arroz integral, batata, mandioca)\n- 🚫 Evite ultraprocessados, açúcar e gordura trans\n- 💧 Hidrate-se: 35ml/kg de peso\n- ⏰ Não pule refeições\n\nDeficit calórico de 300-500kcal/dia = perda de 0,3-0,5kg/semana (saudável e sustentável).` },
        { t: /(vacina|imuniza|vacin)/, r: `**Vacinas importantes para adultos (Calendário SUS):**\n\n- 💉 Febre amarela — dose única\n- 💉 Hepatite B — 3 doses\n- 💉 Influenza — anual (outubro)\n- 💉 Tríplice viral (SCR) — 2 doses\n- 💉 dT (difteria/tétano) — a cada 10 anos\n- 💉 Covid-19 — conforme calendário\n\nConsulte sua UBS (posto de saúde) para verificar seu cartão de vacinas! O SUS oferece tudo **gratuitamente**.` },
    ];

    for (const { t, r } of temas) {
        if (t.test(n)) {
            return { txt: r, src: 'Base Médica Baymax', card: null, fala: curto(r), emg: false };
        }
    }

    // Resposta de não compreensão com sugestões
    return {
        txt: `Não encontrei informações específicas sobre **"${txt.slice(0, 60)}"** nas minhas bases de dados. 🤔\n\nPosso ajudar com:\n- 🩺 **Doenças:** "o que é diabetes?", "sintomas de gripe"\n- 💊 **Remédios:** "remédio para dor de cabeça"\n- 🥗 **Nutrição:** "calorias do frango", "tabela nutricional do arroz"\n- 🏃 **Exercícios:** "exercício para emagrecer"\n- 📊 **IMC:** "meu peso é 70kg e altura 1,75m"\n- ☀️ **Vitaminas:** "vitamina D", "ferro"\n- 🆘 **Socorros:** "primeiros socorros engasgo"\n\nTente perguntar de forma mais específica! 😊`,
        src: '', card: null,
        fala: 'Não encontrei informações sobre isso. Tente perguntar sobre doenças, remédios, calorias ou exercícios de forma mais específica.',
        emg: false
    };
}

/* ═══════════════════════════════════════
   ENVIO PRINCIPAL
═══════════════════════════════════════ */
async function enviar() {
    const inp = document.getElementById('perg');
    const txt = inp.value.trim();
    if (!txt || document.getElementById('sbtn').disabled) return;
    inp.value = ''; inp.style.height = 'auto';
    document.getElementById('sbtn').disabled = true;
    addMsg(txt, 'user');
    addTyping();

    let result = null;
    try {
        result = await rotear(txt);
    } catch (e) {
        console.error('Erro:', e);
        result = gerarRespostaLocal(txt, norm(txt));
    }

    rmTy(); clrSt();
    addMsg(result.txt, 'bot', result.src, result.card, result.emg);
    if (result.fala) falar(result.fala);
    document.getElementById('sbtn').disabled = false;
}

/* ═══════════════════════════════════════
   INIT
═══════════════════════════════════════ */
window.addEventListener('load', () => {
    // Pré-carregar vozes nativas
    if (window.speechSynthesis) {
        window.speechSynthesis.getVoices();
        window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
    }

    // Altura dinâmica para mobile
    function fixH() {
        const els = ['header', '.vbar', '#sugs', '#sbar', '.iarea'];
        const used = els.reduce((s, sel) => { const e = document.querySelector(sel); return s + (e ? e.offsetHeight : 0); }, 0);
        document.getElementById('chat').style.maxHeight = (window.innerHeight - used - 2) + 'px';
    }
    window.addEventListener('resize', fixH);
    setTimeout(fixH, 80);

    // Boas-vindas
    setTimeout(() => {
        const h = new Date().getHours();
        const G = h < 12 ? '☀️ Bom dia' : h < 18 ? '🌤️ Boa tarde' : '🌙 Boa noite';
        const Gv = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
        addMsg(`${G}! Eu sou o **Baymax**, seu assistente pessoal de saúde. 🤖❤️\n\nPosso ajudar com **doenças, sintomas, remédios, nutrição, exercícios, vitaminas, IMC** e muito mais — sem precisar de internet para a maioria das perguntas!\n\nComo posso cuidar de você hoje?`, 'bot', '');
        // Só fala após interação (click) — por isso delay e verificação
        document.addEventListener('click', function falaIntro() {
            falar(`${Gv}! Eu sou Baymax, seu assistente pessoal de saúde. Como posso cuidar de você hoje?`);
            document.removeEventListener('click', falaIntro);
        }, { once: true });
    }, 500);
});
