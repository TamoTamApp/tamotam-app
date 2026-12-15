import React, { useState } from "react";
import {
  ColorSchemeName,
  Image,
  ImageSourcePropType,
  Platform,
  StyleSheet,
  View,
} from "react-native";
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
  const markerImage = event.isUserEvent
    ? require("../assets/images/icon-map-user-event.png")
    : require("../assets/images/icon-map-tamotam-event.png");
  const textColor = colorScheme === "dark" ? Colors.dark.text : Colors.light.text;
  const backgroundColor = colorScheme === "dark" ? Colors.dark.background : Colors.light.background;

  const onPhotoReady = () => {
    setTimeout(() => setTracksInfoWindowChanges(false), 200);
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
      // A custom child view becomes the iOS icon. Selecting that icon crashes
      // Google Maps. The pin is a static image, the same as before this card.
      icon={markerImage}
      image={markerImage}
      onCalloutPress={() => onSave(event)}
      tracksInfoWindowChanges={tracksInfoWindowChanges}
      tracksViewChanges={false}
    >
      <Callout
        onPress={() => onSave(event)}
        style={[
          styles.callout,
          {
            backgroundColor,
            borderColor: textColor,
          },
        ]}
        tooltip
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
        <View style={[styles.saveRow, { backgroundColor: textColor }]}>
          <MaterialIcons color={backgroundColor} name="check-circle-outline" size={22} />
          <StyledText style={[styles.saveLabel, { color: backgroundColor }]}>Save</StyledText>
        </View>
      </Callout>
    </Marker>
  );
}

const cardWidth: number = Platform.OS === "android" ? 320 : 280;
const photoWidth: number = cardWidth - 26;

const styles = StyleSheet.create({
  callout: {
    borderRadius: 10,
    borderWidth: 1,
    height: Platform.OS === "android" ? 480 : 440,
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
