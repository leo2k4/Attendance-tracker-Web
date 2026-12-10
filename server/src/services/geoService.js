import { getDistance } from 'geolib';

export const distanceMeters = (lat, lng, latitude, longitude) =>
  getDistance({ latitude: lat, longitude: lng }, { latitude, longitude });

export const isWithinRadius = (lat, lng, latitude, longitude, radius) =>
  distanceMeters(lat, lng, latitude, longitude) <= radius;
