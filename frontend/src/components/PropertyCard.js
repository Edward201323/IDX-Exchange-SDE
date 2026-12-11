import { useLayoutEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import { Link, useNavigate } from 'react-router-dom';
import PropertyImageCarousel from './PropertyImageCarousel';
import useFavorites from '../hooks/useFavorites';
import { homeTypeLabel, listingStatus, numberLabel, priceLabel, unitLabel } from '../utils/property';
import { isReturnTarget, nameSharedPhoto, supportsViewTransitions, viewTransition } from '../utils/transition';

export default function PropertyCard({ property, highlighted = false, onHover }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const navigate = useNavigate();
  const card = useRef(null);
  const saved = isFavorite(property.L_ListingID);
  const address = property.L_Address || 'Address unavailable';
  const location = [property.L_City, property.L_State, property.L_Zip].filter(Boolean).join(', ');
  const status = listingStatus(property);
  const type = homeTypeLabel(property.L_Type_);
  const href = `/property/${encodeURIComponent(property.L_ListingID)}`;
  // The detail page paints from this copy at once, then refreshes from the API.
  const state = { listing: property, fromResults: true };

  // Coming back from this listing: its photo is the landing spot for the shared-element morph.
  useLayoutEffect(() => {
    if (isReturnTarget(property.L_ListingID)) nameSharedPhoto(card.current?.querySelector('.property-photo'));
  }, [property.L_ListingID]);

  function open(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!supportsViewTransitions()) return;
    event.preventDefault();
    nameSharedPhoto(card.current?.querySelector('.property-photo'), property.L_ListingID);
    viewTransition(() => navigate(href, { state }));
  }

  return (
    <article ref={card} className={`property-card${highlighted ? ' is-highlighted' : ''}`} aria-label={address}
      onMouseEnter={onHover ? () => onHover(true) : undefined} onMouseLeave={onHover ? () => onHover(false) : undefined}>
      <PropertyImageCarousel key={JSON.stringify([property.L_ListingID, property.L_Photos])} photos={property.L_Photos} address={address} />
      {status && <span className={`status-pill status-${status.tone} card-status`}>{status.label}</span>}
      <div className="property-body">
        <div className="property-topline">
          <p className="property-price">{priceLabel(property.L_SystemPrice)}</p>
          {type && <span className="property-type">{type}</span>}
        </div>
        <dl className="property-facts">
          <div><dt>{unitLabel(property.L_Keyword2, 'bed')}</dt><dd>{numberLabel(property.L_Keyword2)}</dd></div>
          <div><dt>{unitLabel(property.LM_Dec_3, 'bath')}</dt><dd>{numberLabel(property.LM_Dec_3)}</dd></div>
          <div><dt>sq ft</dt><dd>{numberLabel(property.LM_Int2_3)}</dd></div>
        </dl>
        <h3><Link className="property-detail-link" to={href} state={state} onClick={open}><span>{address}</span></Link></h3>
        <p className="property-location">{location || 'Location unavailable'}</p>
        {property.LO1_OrganizationName && <p className="property-broker">Listed by {property.LO1_OrganizationName}</p>}
      </div>
      <button className="favorite-button" aria-label={saved ? `Remove ${address} from saved` : `Save ${address}`} aria-pressed={saved} onClick={event => { event.preventDefault(); event.stopPropagation(); toggleFavorite(property); }}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 10-7 10z" /></svg>
      </button>
    </article>
  );
}

// Legacy RETS rows leave most fields nullable; only the listing ID is guaranteed.
PropertyCard.propTypes = {
  property: PropTypes.shape({
    L_ListingID: PropTypes.string.isRequired,
    L_Address: PropTypes.string,
    L_City: PropTypes.string,
    L_State: PropTypes.string,
    L_Zip: PropTypes.string,
    L_SystemPrice: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    L_Keyword2: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    LM_Dec_3: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    LM_Int2_3: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
    L_Photos: PropTypes.oneOfType([PropTypes.string, PropTypes.array]),
    LO1_OrganizationName: PropTypes.string,
  }).isRequired,
  highlighted: PropTypes.bool,
  onHover: PropTypes.func,
};
