import React, { useRef, useState } from "react";
import {
  ColorSchemeName,
  Image,
  ImageSourcePropType,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { Marker } from "react-native-maps";
import { MaterialIcons } from "@expo/vector-icons";

import Colors from "../constants/Colors";
import StyledText from "./StyledText";
import { Event } from "../interfaces/event";

const PLACEHOLDER: ImageSourcePropType = require("../assets/images/no-image.jpeg");

type Coordinate = {
  latitude: number;
  longitude: number;
};

type MarkerProps = {
  /**
   * Read by react-native-map-clustering on this element. false keeps a
   * user-created event as its own pin instead of folding it into a bubble.
   */
  cluster?: boolean;
  coordinate: Coordinate;
  event: Event;
  onOpen: (event: Event) => void;
};

type CardProps = {
  colorScheme: ColorSchemeName;
  event: Event;
  onClose: () => void;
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
 * The pin has to be a sized child on iOS. The image prop never paints there,
 * which is why the icon disappeared. The card is not a map callout: opening
 * a callout from this icon is what crashes Google Maps.
 */
export default function EventMapMarker({ coordinate, event, onOpen }: MarkerProps) {
  const [tracksPin, setTracksPin] = useState<boolean>(Platform.OS === "ios");
  const pinReady = useRef<{ layout: boolean; loaded: boolean }>({ layout: false, loaded: false });
  const hidePinTracking = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markerImage = event.isUserEvent
    ? require("../assets/images/icon-map-user-event.png")
    : require("../assets/images/icon-map-tamotam-event.png");

  const stopPinTracking = () => {
    if (Platform.OS !== "ios" || !pinReady.current.layout || !pinReady.current.loaded) {
      return;
    }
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
      onPress={() => onOpen(event)}
      tracksViewChanges={Platform.OS === "ios" ? tracksPin : false}
      {...(Platform.OS === "ios"
        ? {}
        : { icon: markerImage, image: markerImage })}
    >
      {Platform.OS === "ios" ? (
        <View
          onLayout={() => {
            pinReady.current.layout = true;
            stopPinTracking();
          }}
          style={styles.pin}
        >
          <Image
            onLoad={() => {
              pinReady.current.loaded = true;
              stopPinTracking();
            }}
            resizeMode="contain"
            source={markerImage}
            style={styles.pinImage}
          />
        </View>
      ) : null}
    </Marker>
  );
}

export function EventDetailsCard({ colorScheme, event, onClose, onSave }: CardProps) {
  const [failed, setFailed] = useState<boolean>(false);
  const textColor = colorScheme === "dark" ? Colors.dark.text : Colors.light.text;
  const backgroundColor = colorScheme === "dark" ? Colors.dark.background : Colors.light.background;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor,
          borderColor: textColor,
        },
      ]}
    >
      <TouchableOpacity onPress={onClose} style={styles.closeRow}>
        <MaterialIcons color={textColor} name="close" size={22} />
      </TouchableOpacity>
      <StyledText numberOfLines={2} style={styles.title}>
        {event.title ? event.title : "No information about title."}
      </StyledText>
      <View style={styles.imageFrame}>
        <Image
          onError={() => setFailed(true)}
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
      <TouchableOpacity
        onPress={() => onSave(event)}
        style={[styles.saveRow, { backgroundColor: textColor }]}
      >
        <MaterialIcons color={backgroundColor} name="check-circle-outline" size={22} />
        <StyledText style={[styles.saveLabel, { color: backgroundColor }]}>Save</StyledText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 10,
    borderWidth: 1,
    bottom: 24,
    left: 16,
    padding: 12,
    position: "absolute",
    right: 16,
    zIndex: 20,
  },
  closeRow: {
    alignItems: "flex-end",
  },
  description: {
    fontSize: 14,
    textAlign: "justify",
  },
  eventImage: {
    height: 140,
    width: "100%",
  },
  imageFrame: {
    height: 140,
    marginVertical: 8,
    overflow: "hidden",
    width: "100%",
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
  saveLabel: {
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 6,
  },
  saveRow: {
    alignItems: "center",
    borderRadius: 8,
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 8,
    paddingVertical: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: "bold",
    textAlign: "center",
  },
});
