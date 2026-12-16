import Graphic from '@arcgis/core/Graphic';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import MapView from '@arcgis/core/views/MapView';

import { IMapConfig } from 'api/map_config/types';

import { PIN_LABEL_ATTRIBUTE } from 'components/EsriMap/utils';

import {
  getCoordinatesFromMultiPointData,
  isMultiPointInput,
  updateMultiPointsDataAndDisplay,
} from './multiPointUtils';

export type MapInputType = 'line' | 'polygon' | 'multipoint';

// getUserInputPoints
// Description: Gets the user input points (as GeoJSON) from a MapView
export const getUserInputPoints = (
  mapView: MapView | null | undefined
): number[][] => {
  const filteredGraphics: Graphic[] = [];

  // We store all user input data in it's own graphics layer
  const userGraphicsLayer = getUserInputGraphicsLayer(mapView);

  // TODO: Fix this the next time the file is edited.
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  userGraphicsLayer?.graphics?.forEach((graphic) => {
    // A pin's number sits at the same spot as the pin, so counting it here
    // would read every pin twice.
    if (
      graphic.geometry?.type === 'point' &&
      !graphic.attributes?.[PIN_LABEL_ATTRIBUTE]
    ) {
      // We want just a list of the points
      filteredGraphics.push(graphic);
    }
  });

  return filteredGraphics.map((graphic) => {
    const point = graphic.geometry as __esri.Point;
    return [point.longitude || 0, point.latitude || 0];
  });
};

// updateDataAndDisplay
// Description: Updates the data and display
export const updateDataAndDisplay = ({
  data,
  mapView,
  inputType,
  theme,
  isMobileOrSmaller,
}: UpdateDataAndDisplayProps) => {
  if (isMultiPointInput(inputType)) {
    updateMultiPointsDataAndDisplay({
      data: getCoordinatesFromMultiPointData(data, inputType),
      mapView,
      inputType,
      tenantPrimaryColor: theme.colors.tenantPrimary,
      isMobileOrSmaller,
    });
  }
};

type UpdateDataAndDisplayProps = {
  data: any;
  mapView: MapView | null | undefined;
  inputType: MapInputType;
  theme: any;
  isMobileOrSmaller?: boolean;
};

// getUserInputGraphicsLayer
// Description: Gets the user input graphics layer
export const getUserInputGraphicsLayer = (mapView?: MapView | null) => {
  if (mapView) {
    // TODO: Fix this the next time the file is edited.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    return mapView?.map?.layers?.find(
      (layer) => layer.title === 'User Input'
    ) as GraphicsLayer;
  }
  return;
};

// getInitialMapCenter
// Description: Gets the initial map center when loading the map.
export const getInitialMapCenter = (mapConfig: IMapConfig | undefined) =>
  mapConfig?.data.attributes.center_geojson;
