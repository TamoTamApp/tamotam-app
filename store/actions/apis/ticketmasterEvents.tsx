
import { analytics, crashlytics } from "../../../helpers/firebase";
import axios, { AxiosResponse } from 'axios';

import readItemFromStorage from '../../../common/readItemFromStorage';
import { publishStoredEvents } from '../../../common/publishStoredEvents';
import writeItemToStorage from '../../../common/writeItemToStorage';
import {
  TICKETMASTER_API_KEY,
  TICKETMASTER_NUMBER_OF_PAGES,
  TICKETMASTER_SIZE,
  // @ts-ignore
} from '@env';
import { Event } from '../../../interfaces/event';

export const SET_EVENTS = 'SET_EVENTS';

export const fetchTicketmasterEvents: () => (dispatch: any) => void = () => {
  return async (dispatch: any) => {
    const storedPromise: Promise<Event[]> = publishStoredEvents(dispatch);
    const fetched: Event[] = [];

    const ticketmasterCountries: string[] = [
      'AT',
      'AU',
      'BE',
      'CA',
      'CH',
      'CZ',
      'DE',
      'DK',
      'ES',
      'FI',
      'GB',
      'IE',
      'LU',
      'MX',
      'NO',
      'NL',
      'PL',
      'PT',
      'SE',
      'US',
    ];
    for (const country of ticketmasterCountries) {
      for (let page: number = 0; page < TICKETMASTER_NUMBER_OF_PAGES; page++) {
        await axios({
          method: 'GET',
          url: `https://app.ticketmaster.com/discovery/v2/events.json?countryCode=${country}&apikey=${TICKETMASTER_API_KEY}&size=${TICKETMASTER_SIZE}&page=${page}`,
        })
          .then((response: AxiosResponse<any, any>) => {
            const pageEvents: Event[] = [];
            for (const id in response.data._embedded.events) {
              pageEvents.push({
                id: 'ticketmaster' + response.data._embedded.events[id].id,
                date: new Date(
                  response.data._embedded.events[id].dates.start.dateTime,
                ),
                description:
                  response.data._embedded.events[id]._embedded.venues[0].city
                    .name,
                imageUrl: response.data._embedded.events[id].images[0].url,
                isUserEvent: false,
                latitude:
                  response.data._embedded.events[id]._embedded.venues[0]
                    .location.latitude,
                longitude:
                  response.data._embedded.events[id]._embedded.venues[0]
                    .location.longitude,
                title: response.data._embedded.events[id].name,
              });
            }
            if (pageEvents.length > 0) {
              fetched.push(...pageEvents);
              dispatch({
                type: SET_EVENTS,
                events: pageEvents,
              });
            }
            analytics().logEvent('custom_log', {
              description:
                '--- Analytics: store -> actions -> ticketmasterEvents -> fetchTicketmasterEvents -> try, pageEvents: ' +
                pageEvents.length,
            });
          })
          .catch((error: unknown) => {
            if (error instanceof Error) {
              analytics().logEvent('custom_log', {
                description:
                  '--- Analytics: store -> actions -> ticketmasterEvents -> fetchTicketmasterEvents -> catch, error: ' +
                  error,
              });
              crashlytics().recordError(error);
            }
          })
          .finally(() => {
            analytics().logEvent('custom_log', {
              description:
                '--- Analytics: store -> actions -> ticketmasterEvents -> fetchTicketmasterEvents -> finally',
            });
          });
      }
    }
    const eventsInStorage: Event[] = await storedPromise;
    eventsInStorage.push(...fetched);
    writeItemToStorage(eventsInStorage);
  };
};

const nearbyRequests = new Set<string>();

function eventFromTicketmaster(raw: any): Event | null {
  const venue = raw?._embedded?.venues?.[0];
  const latitude = Number(venue?.location?.latitude);
  const longitude = Number(venue?.location?.longitude);
  const when = raw?.dates?.start?.dateTime || raw?.dates?.start?.localDate;
  const date = new Date(when);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(date.getTime()) ||
    date.getTime() <= Date.now()
  ) {
    return null;
  }

  return {
    id: 'ticketmaster' + raw.id,
    date,
    description: venue?.city?.name || '',
    imageUrl: raw?.images?.[0]?.url || '',
    isUserEvent: false,
    latitude,
    longitude,
    title: raw?.name || '',
  };
}

export const fetchTicketmasterEventsNear = (
  latitude: number,
  longitude: number,
) => {
  return async (dispatch: any) => {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return;
    }

    const areaKey = `${latitude.toFixed(1)},${longitude.toFixed(1)}`;
    if (nearbyRequests.has(areaKey)) {
      return;
    }
    nearbyRequests.add(areaKey);

    const fetched: Event[] = [];
    try {
      for (let page = 0; page < 2; page += 1) {
        const response: AxiosResponse<any, any> = await axios({
          method: 'GET',
          url: 'https://app.ticketmaster.com/discovery/v2/events.json',
          params: {
            apikey: TICKETMASTER_API_KEY,
            latlong: `${latitude},${longitude}`,
            radius: 800,
            unit: 'km',
            size: 100,
            page,
            sort: 'date,asc',
          },
        });
        const rawEvents = response.data?._embedded?.events;
        if (!Array.isArray(rawEvents) || rawEvents.length === 0) {
          break;
        }
        const pageEvents: Event[] = [];
        for (const raw of rawEvents) {
          const event = eventFromTicketmaster(raw);
          if (event) {
            pageEvents.push(event);
          }
        }
        if (pageEvents.length > 0) {
          fetched.push(...pageEvents);
          dispatch({
            type: SET_EVENTS,
            events: pageEvents,
          });
        }
      }
    } catch (error: unknown) {
      nearbyRequests.delete(areaKey);
      if (error instanceof Error) {
        crashlytics().recordError(error);
      }
      return;
    }

    if (fetched.length === 0) {
      return;
    }

    const stored = await readItemFromStorage();
    const existing: Event[] = Array.isArray(stored) ? stored : [];
    const seen = new Set(existing.map((event: Event) => event.id));
    const merged = existing.concat(
      fetched.filter((event: Event) => !seen.has(event.id)),
    );
    writeItemToStorage(merged);
  };
};
