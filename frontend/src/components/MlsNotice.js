import { dateLabel } from '../utils/property';

// MLS compliance block: listing broker attribution, the MLS disclaimer, and when the data was
// last updated. The disclaimer wording is a placeholder: replace it with the exact text the MLS requires.
export default function MlsNotice({ broker, mlsNumber, updated }) {
  const updatedLabel = dateLabel(updated, true);
  return <footer className="mls-notice">
    {(broker || mlsNumber) && <p className="mls-source">
      {broker && <span>Listing provided by {broker}.</span>}{' '}
      {mlsNumber && <span>MLS #{mlsNumber}.</span>}
    </p>}
    <p>Listing information comes from the participating MLS and is provided for consumers’ personal, non-commercial use. It may not be used for any purpose other than to identify properties a consumer may be interested in purchasing. Information is deemed reliable but is not guaranteed accurate by the MLS. Each listing names its listing broker.</p>
    <p className="mls-updated">{updatedLabel ? <>Listing data last updated <time dateTime={updated}>{updatedLabel}</time>.</> : 'Listing data update time unavailable.'}</p>
    <p className="mls-brand">IDX Exchange</p>
  </footer>;
}
