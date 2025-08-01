// Result code mappings with actual meanings
export const RESULT_CODE_MAPPINGS = {
  // 100 series - Sales/Success
  100: { name: 'Sale Verduurzaming', color: '#10B981' }, // Green
  101: { name: 'Sale migreren naar backoffice', color: '#10B981' },
  102: { name: 'Sale Verduurzaming', color: '#10B981' },
  103: { name: 'Financiering afgerond sale', color: '#10B981' },
  128: { name: 'Offerte Getekend', color: '#059669' }, // Darker green
  
  // 200 series - Rejection/Not interested
  200: { name: 'Geen interesse', color: '#EF4444' }, // Red
  202: { name: 'Te duur', color: '#DC2626' },
  203: { name: 'Klant nooit opgenomen', color: '#B91C1C' },
  
  // 300 series - Administrative/Technical issues
  300: { name: 'Fax/modem', color: '#6B7280' }, // Gray
  301: { name: 'Onjuiste Gegevens', color: '#6B7280' },
  302: { name: 'Al klant geworden via ons', color: '#4B5563' },
  303: { name: 'Foutieve kwalificatie planning…', color: '#6B7280' },
  304: { name: 'Recht van verzet', color: '#374151' },
  305: { name: 'Backoffice afgehandeld', color: '#4B5563' },
  306: { name: 'Lead Niet Gekwalificeerd', color: '#6B7280' },
  307: { name: 'Foutieve kwalificatie planning & Reclamatie', color: '#6B7280' },
  308: { name: 'Lead Niet Gekwalificeerd & Reclamatie', color: '#6B7280' },
  
  // 400 series - No answer/Voicemail
  400: { name: 'Geen Gehoor Auto', color: '#9CA3AF' }, // Light gray
  402: { name: 'Voicemail', color: '#6B7280' },
  
  // 450-470 series - Callbacks
  450: { name: 'Normale belafspraak - met lead gepland', color: '#F59E0B' }, // Amber
  451: { name: 'Belangrijke terugbelafspraak - met lead gepland', color: '#D97706' }, // Darker amber
  452: { name: 'Urgente belafspraak - met lead gepland', color: '#DC2626' }, // Red for urgent
  455: { name: 'Zonder lead gepland - Normale belafspraak', color: '#F59E0B' }, // Amber
  456: { name: 'Zonder lead gepland - Belangrijke terugbelafspraak', color: '#D97706' }, // Darker amber
  457: { name: 'Zonder lead gepland - Urgente belafspraak', color: '#DC2626' }, // Red for urgent
  460: { name: 'Belafspraak lange termijn', color: '#FBBF24' }, // Light amber
  470: { name: 'Normale belafspraak netto', color: '#F59E0B' },
  471: { name: 'Belangrijke belafspraak netto', color: '#D97706' },
  472: { name: 'Urgente belafspraak netto', color: '#DC2626' },
  
  // Default for unknown codes
  default: { name: 'Onbekend', color: '#94A3B8' }
};

export const getResultCodeInfo = (code) => {
  return RESULT_CODE_MAPPINGS[code] || {
    ...RESULT_CODE_MAPPINGS.default,
    name: `Code ${code} - ${RESULT_CODE_MAPPINGS.default.name}`
  };
};