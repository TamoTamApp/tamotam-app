import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Marker } from "react-native-maps";

type ClusterGeometry = {
  coordinates: number[];
};

type ClusterProperties = {
  point_count: number;
};

type Props = {
  clusterColor: string;
  clusterFontFamily?: string;
  clusterTextColor: string;
  geometry: ClusterGeometry;
  onPress: () => void;
  properties: ClusterProperties;
};

function markerSize(points: number): { width: number; height: number; size: number; fontSize: number } {
  if (points >= 50) {
    return { width: 84, height: 84, size: 64, fontSize: 20 };
  }
  if (points >= 25) {
    return { width: 78, height: 78, size: 58, fontSize: 19 };
  }
  if (points >= 15) {
    return { width: 72, height: 72, size: 54, fontSize: 18 };
  }
  if (points >= 10) {
    return { width: 66, height: 66, size: 50, fontSize: 17 };
  }
  if (points >= 8) {
    return { width: 60, height: 60, size: 46, fontSize: 17 };
  }
  if (points >= 4) {
    return { width: 54, height: 54, size: 40, fontSize: 16 };
  }
  return { width: 48, height: 48, size: 36, fontSize: 15 };
}

/**
 * Cluster bubbles are custom marker views. On iOS, leaving tracksViewChanges
 * on while later events are still arriving holds every bubble until the last
 * update. Each bubble draws itself, then stops tracking so it stays visible.
 */
export default function EventClusterMarker({
  clusterColor,
  clusterFontFamily,
  clusterTextColor,
  geometry,
  onPress,
  properties,
}: Props) {
  const points: number = properties.point_count;
  const { width, height, fontSize, size } = markerSize(points);
  const [tracksViewChanges, setTracksViewChanges] = useState<boolean>(true);

  useEffect(() => {
    setTracksViewChanges(true);
    const timeout: ReturnType<typeof setTimeout> = setTimeout(() => {
      setTracksViewChanges(false);
    }, 400);
    return () => clearTimeout(timeout);
  }, [points, geometry.coordinates[0], geometry.coordinates[1]]);

  return (
    <Marker
      coordinate={{
        longitude: geometry.coordinates[0],
        latitude: geometry.coordinates[1],
      }}
      onPress={onPress}
      style={{ zIndex: points + 1 }}
      tracksViewChanges={tracksViewChanges}
    >
      <View style={[styles.container, { width, height }]}>
        <View
          style={[
            styles.wrapper,
            {
              backgroundColor: clusterColor,
              width,
              height,
              borderRadius: width / 2,
            },
          ]}
        />
        <View
          style={[
            styles.cluster,
            {
              backgroundColor: clusterColor,
              width: size,
              height: size,
              borderRadius: size / 2,
            },
          ]}
        >
          <Text
            style={[
              styles.text,
              {
                color: clusterTextColor,
                fontSize,
                fontFamily: clusterFontFamily,
              },
            ]}
          >
            {points}
          </Text>
        </View>
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  cluster: {
    alignItems: "center",
    display: "flex",
    justifyContent: "center",
    zIndex: 1,
  },
  container: {
    alignItems: "center",
    display: "flex",
    justifyContent: "center",
  },
  text: {
    fontWeight: "bold",
  },
  wrapper: {
    opacity: 0.5,
    position: "absolute",
    zIndex: 0,
  },
});
