import MapView from '@arcgis/core/views/MapView';

import { getUserInputGraphicsLayer } from './utils';

// clearPointData
// Description: Clears the data a user put on the map: the points in the user
// input layer, and the line a route or an area draws through them, which lives
// in the view's own graphics.
export const clearPointData = (mapView: MapView | null | undefined) => {
  mapView?.graphics.removeAll();
  getUserInputGraphicsLayer(mapView)?.removeAll();
};
