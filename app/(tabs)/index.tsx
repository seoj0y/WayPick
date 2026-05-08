import * as Location from 'expo-location';
import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

const CATEGORIES = [
  { id: '1', name: '편의점', icon: '🏪' },
  { id: '2', name: '카페', icon: '☕' },
  { id: '3', name: '약국', icon: '💊' },
  { id: '4', name: '은행', icon: '💰' },
  { id: '5', name: '은석', icon: '🩷' },
];

const getPostPosition = (word: string) => {
  if (!word) return "";
  const lastChar = word.charCodeAt(word.length - 1);
  if (lastChar < 0xac00 || lastChar > 0xd7a3) return "을/를"; 
  const hasBatchim = (lastChar - 0xac00) % 28 > 0;
  return hasBatchim ? "을" : "를";
};

export default function WayPickMain() {
  const [location, setLocation] = useState<any>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [places, setPlaces] = useState<any[]>([]);

  // 장소를 검색하는 핵심 함수
  const fetchPlaces = async (category: string) => {
    if (!location) return;

    const KAKAO_API_KEY = '72eecde1e635aceb5d0c93d106928ca5'; 
    const categoryCodes: { [key: string]: string } = {
      '편의점': 'CS2', '카페': 'CE7', '약국': 'PM9', '은행': 'BK9'
    };

    const code = categoryCodes[category];
    if (!code) {
      setPlaces([]);
      return;
    }

    try {
      // x=경도(126.xx), y=위도(37.xx) 순서 엄수
      const url = `https://dapi.kakao.com/v2/local/search/category.json?category_group_code=${code}&x=${location.longitude}&y=${location.latitude}&radius=2000`;
      
      const response = await fetch(url, {
        headers: {
          Authorization: `KakaoAK ${KAKAO_API_KEY}`,
        },
      });

      const data = await response.json();
      
      if (data.documents) {
        const formattedPlaces = data.documents.map((p: any) => ({
          id: p.id,
          name: p.place_name,
          latitude: parseFloat(p.y),
          longitude: parseFloat(p.x),
        }));
        setPlaces(formattedPlaces);
      }
    } catch (error) {
      console.error("데이터 로드 실패:", error);
    }
  };

  useEffect(() => {
    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('권한 거부', '위치 권한이 필요합니다.');
        return;
      }

      let curLocation = await Location.getCurrentPositionAsync({});
      setLocation({
        latitude: curLocation.coords.latitude,
        longitude: curLocation.coords.longitude,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    })();
  }, []);

  return (
    <View style={styles.container}>
      {/* 지도 영역 */}
      <MapView 
        style={styles.map}
        region={location || undefined}
        showsUserLocation={true}
        followsUserLocation={true}
      >
        {places.map((place) => (
          <Marker
            key={place.id}
            coordinate={{ latitude: place.latitude, longitude: place.longitude }}
            title={place.name}
            pinColor="#FF8C00"
          />
        ))}
      </MapView>

      {/* 카테고리 선택 영역 */}
      <View style={styles.categoryContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {CATEGORIES.map((item) => (
            <TouchableOpacity 
              key={item.id} 
              style={[styles.categoryChip, selectedCategory === item.name && styles.selectedChip]}
              onPress={() => {
                setSelectedCategory(item.name);
                fetchPlaces(item.name);
              }}
            >
              <Text style={styles.chipText}>{item.icon} {item.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 하단 안내 카드 */}
      {selectedCategory && (
        <View style={styles.infoCard}>
          <Text style={styles.infoText}>
            📍 주변 {places.length}개의 {selectedCategory}{getPostPosition(selectedCategory)} 찾았습니다!
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: '100%', height: '100%' },
  categoryContainer: { position: 'absolute', top: 60, width: '100%' },
  scrollContent: { paddingHorizontal: 15 },
  categoryChip: { backgroundColor: 'white', paddingHorizontal: 15, paddingVertical: 10, borderRadius: 20, marginRight: 10, elevation: 3 },
  selectedChip: { backgroundColor: '#FF8C00' },
  chipText: { fontWeight: 'bold' },
  infoCard: { position: 'absolute', bottom: 40, left: 20, right: 20, backgroundColor: 'rgba(0,0,0,0.8)', padding: 15, borderRadius: 10 },
  infoText: { color: 'white', textAlign: 'center', fontWeight: 'bold' }
});