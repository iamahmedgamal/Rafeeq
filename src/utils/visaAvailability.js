// How each visa type is applied for, read from that type's own «تقدّم فين» sentence in visaGuides.js.
// It is a reading of the sentence, not a rule guessed at runtime: when a sentence changes, this entry is
// re-read and edited with it. tests/visaAvailability.test.mjs fails if a visa type has no entry here.
//   online        the applicant submits on an official site or app
//   center        the applicant goes in person to a mission, consulate or visa application centre
//   third         someone else submits: an agent, airline, hotel, employer, university or sponsor
//   on-arrival    the visa is issued on arrival
//   none-required no application at all
export const VISA_AVAILABILITY = {
  'sa/tourist': ['online'],
  'sa/family': ['center'],
  'sa/umrah': ['third'],
  'sa/work': ['center'],
  'ae/tourist': ['third'],
  'ae/tourist-multi-5y': ['online'],
  'ae/visit-relative-friend': ['online', 'center'],
  'ae/work': ['third'],
  'ae/student': ['third'],
  'ae/transit': ['third'],
  'tr/evisa': ['online'],
  'tr/work': ['center'],
  'jo/visit': ['online', 'on-arrival'],
  'qa/tourist-a1': ['online'],
  'om/visa-free': ['none-required'],
  'om/evisa': ['online'],
  'bh/visit-2w': ['online'],
  'schengen/short-stay': ['center'],
  'uk/standard-visitor': ['online', 'center'],
  'us/b1-b2': ['center'],
  // No badge: see VISA_AVAILABILITY_UNREAD for why each one is empty.
  'libya/visit-and-work-entry': [],
  'sudan/visit': ['center'],
  'malaysia/tourist-social-visit': [],
  'canada/visitor-visa-trv': ['online', 'center'],
  'australia/visitor-600': [],
  'kuwait/tourist': ['online', 'third'],
  'kuwait/family-visit': ['center'],
  'kuwait/work': ['third', 'center'],
  'lebanon/tourist': ['center', 'on-arrival'],
  'lebanon/work': ['center'],
  'iraq/tourist': ['center'],
  'iraq/work': ['center'],
}
// A type with no badge has to say why, so an empty list is a decision on the record and not an oversight.
//   no-sentence                 the type carries no «تقدّم فين» line at all
//   sentence-has-no-applicant   the line names an authority but never says who applies, so it cannot be read
export const VISA_AVAILABILITY_UNREAD = {
  'libya/visit-and-work-entry': 'no-sentence',
  'malaysia/tourist-social-visit': 'no-sentence',
  'australia/visitor-600': 'no-sentence',
}
export const visaAvailabilityFor = (countryId, typeId) => VISA_AVAILABILITY[countryId + '/' + typeId] || []
