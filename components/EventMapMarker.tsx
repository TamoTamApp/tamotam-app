import React, { useEffect, useRef, useState } from "react";
import {
  ColorSchemeName,
  Image,
  ImageSourcePropType,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { Button } from "react-native-paper";
import { Callout, Marker } from "react-native-maps";
import { MaterialIcons } from "@expo/vector-icons";

import Colors from "../constants/Colors";
import StyledText from "./StyledText";
import { Event } from "../interfaces/event";

const PLACEHOLDER: ImageSourcePropType = require("../assets/images/no-image.jpeg");

type Coordinate = {
  latitude: number;
  longitude: number;
};

type Props = {
  /**
   * Read by react-native-map-clustering on this element. false keeps a
   * user-created event as its own pin instead of folding it into a bubble.
   */
  cluster?: boolean;
  colorScheme: ColorSchemeName;
  coordinate: Coordinate;
  event: Event;
  onSave: (event: Event) => void;
};

function photoSource(imageUrl: string, failed: boolean): ImageSourcePropType {
  if (failed || typeof imageUrl !== "string") {
    return PLACEHOLDER;
  }
  const trimmed = imageUrl.trim();
  if (!trimmed) {
    return PLACEHOLDER;
  }
  const uri = trimmed.startsWith("//") ? `https:${trimmed}` : trimmed;
  if (!/^https?:\/\//i.test(uri)) {
    return PLACEHOLDER;
  }
  return { uri };
}

/**
 * The callout is drawn once. A remote photo is still loading at that moment,
 * so both platforms kept a blank image. Tracking stays on until the photo
 * has painted, then stops.
 */
export default function EventMapMarker({ colorScheme, coordinate, event, onSave }: Props) {
  const [failed, setFailed] = useState<boolean>(false);
  const [tracksInfoWindowChanges, setTracksInfoWindowChanges] = useState<boolean>(true);
  // iOS snapshots a custom marker. With tracking left on and no sized child,
  // the pin bitmap collapses to a vertical line. Track only until that child
  // has a real frame, then stop. Leaving it on also bakes the open callout
  // into the pin, so photo tiles sit on the map under the card.
  const [tracksPin, setTracksPin] = useState<boolean>(Platform.OS === "ios");
  const hidePinTracking = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markerImage = event.isUserEvent
    ? require("../assets/images/icon-map-user-event.png")
    : require("../assets/images/icon-map-tamotam-event.png");
  const textColor = colorScheme === "dark" ? Colors.dark.text : Colors.light.text;
  const backgroundColor = colorScheme === "dark" ? Colors.dark.background : Colors.light.background;

  useEffect(() => {
    const fallback: ReturnType<typeof setTimeout> | null =
      Platform.OS === "ios" ? setTimeout(() => setTracksPin(false), 800) : null;
    return () => {
      if (fallback) {
        clearTimeout(fallback);
      }
      if (hidePinTracking.current) {
        clearTimeout(hidePinTracking.current);
      }
    };
  }, []);

  const onPhotoReady = () => {
    // redraw() nil's the iOS marker view. Doing that while the card is opening
    // crashes Google Maps. Tracking the info window is enough for the photo.
    setTimeout(() => setTracksInfoWindowChanges(false), 200);
  };

  const stopPinTracking = () => {
    if (hidePinTracking.current) {
      clearTimeout(hidePinTracking.current);
    }
    hidePinTracking.current = setTimeout(() => setTracksPin(false), 300);
  };

  return (
    <Marker
      coordinate={{
        latitude: Number.isFinite(Number(coordinate.latitude))
          ? Number(coordinate.latitude)
          : 32.2332,
        longitude: Number.isFinite(Number(coordinate.longitude))
          ? Number(coordinate.longitude)
          : 5.213,
      }}
      onCalloutPress={() => onSave(event)}
      tracksInfoWindowChanges={tracksInfoWindowChanges}
      tracksViewChanges={Platform.OS === "ios" ? tracksPin : false}
      zIndex={event.isUserEvent ? 999 : 1}
      {...(Platform.OS === "android" ? { icon: markerImage, image: markerImage } : {})}
    >
      {Platform.OS === "ios" ? (
        <View onLayout={stopPinTracking} style={styles.pin}>
          <Image
            onLoad={stopPinTracking}
            resizeMode="contain"
            source={markerImage}
            style={styles.pinImage}
          />
        </View>
      ) : null}
      <Callout onPress={() => onSave(event)} style={styles.callout} tooltip>
        <View
          style={[
            styles.card,
            {
              backgroundColor,
              borderColor: textColor,
            },
          ]}
        >
        <StyledText numberOfLines={2} style={styles.title}>
          {event.title ? event.title : "No information about title."}
        </StyledText>
        <View style={styles.imageFrame}>
          <Image
            onError={() => {
              setFailed(true);
              onPhotoReady();
            }}
            onLoad={onPhotoReady}
            resizeMode="cover"
            source={photoSource(event.imageUrl, failed)}
            style={styles.eventImage}
          />
        </View>
        <StyledText numberOfLines={3} style={styles.description}>
          {event.description ? event.description : "No information about description."}
        </StyledText>
        <StyledText style={styles.description}>
          🗓️{" "}
          {new Date(event.date) instanceof Date
            ? new Date(event.date).toLocaleDateString()
            : "No information"}
        </StyledText>
        <StyledText style={styles.description}>
          🕒{" "}
          {new Date(event.date) instanceof Date
            ? new Date(event.date).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "No information"}
        </StyledText>
        {Platform.OS === "android" ? (
          <StyledText
            style={[
              styles.saveButtonAndroid,
              {
                backgroundColor: textColor,
                color: backgroundColor,
              },
            ]}
          >
            <MaterialIcons color={backgroundColor} name="check-circle-outline" size={44} /> SAVE
          </StyledText>
        ) : (
          <Button
            buttonColor={textColor}
            icon="check-circle-outline"
            labelStyle={{ fontSize: 16 }}
            mode="contained"
            textColor={backgroundColor}
          >
            Save
          </Button>
        )}
        </View>
      </Callout>
    </Marker>
  );
}

const cardWidth: number = Platform.OS === "android" ? 320 : 280;
const photoWidth: number = cardWidth - 26;

const styles = StyleSheet.create({
  callout: {
    height: Platform.OS === "android" ? 480 : 440,
    width: cardWidth,
  },
  card: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: "hidden",
    padding: 12,
    width: cardWidth,
  },
  description: {
    fontSize: 14,
    textAlign: "justify",
  },
  eventImage: {
    height: 140,
    width: photoWidth,
  },
  imageFrame: {
    height: 140,
    marginVertical: 8,
    overflow: "hidden",
    width: photoWidth,
  },
  pin: {
    alignItems: "center",
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  pinImage: {
    height: 48,
    width: 48,
  },
  saveButtonAndroid: {
    fontSize: 20,
    textAlign: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
});
