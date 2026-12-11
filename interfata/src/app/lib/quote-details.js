// Detaliile comerciale ale unei liste de prețuri (folosite și de agenți, și în administrare).
export var createEmptyQuoteDetails = () => ({
  customerContact: '',
  deliveryCity: '',
  deliveryAddress: '',
  paymentTerms: '',
  deliveryTime: '',
  orderConditions: '',
});
export function formatDeliveryAddress(e) {
  return e.delivery === 'exw'
    ? 'ELECTRIC SRL · B-dul București nr. 16A, Focșani'
    : [e.deliveryAddress, e.deliveryCity, e.countyName].filter(Boolean).join(', ');
}
