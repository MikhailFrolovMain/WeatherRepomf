import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type City = {
  id: string;
  name: string;
  region: string;
  latitude: number;
  longitude: number;
};

type CityWeather = City & {
  temperature: number;
  windspeed: number;
  weathercode: number;
};

type SortOrder = 'default' | 'desc' | 'asc';

const CITIES: City[] = [
  { id: '1', name: 'Ljubljana', region: 'Osrednjeslovenska', latitude: 46.0569, longitude: 14.5058 },
  { id: '2', name: 'Maribor', region: 'Podravska', latitude: 46.5547, longitude: 15.6459 },
  { id: '3', name: 'Velenje', region: 'Savinjska', latitude: 46.3592, longitude: 15.1103 },
  { id: '4', name: 'Celje', region: 'Savinjska', latitude: 46.2397, longitude: 15.2677 },
  { id: '5', name: 'Koper', region: 'Obalno-kraška', latitude: 45.5481, longitude: 13.7302 },
  { id: '6', name: 'Kranj', region: 'Gorenjska', latitude: 46.2389, longitude: 14.3556 },
  { id: '7', name: 'Novo mesto', region: 'Jugovzhodna', latitude: 45.8040, longitude: 15.1689 },
  { id: '8', name: 'Bled', region: 'Gorenjska', latitude: 46.3683, longitude: 14.1146 },
];

function getWeatherInfo(code: number): {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
} {
  if (code === 0) {
    return { label: 'Jasno', icon: 'sunny', color: '#FFD60A' };
  }
  if (code === 1 || code === 2) {
    return { label: 'Delno oblačno', icon: 'partly-sunny', color: '#FF9F0A' };
  }
  if (code === 3) {
    return { label: 'Oblačno', icon: 'cloudy', color: '#A0A0A5' };
  }
  if (code === 45 || code === 48) {
    return { label: 'Megla', icon: 'cloud', color: '#8E8E93' };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return { label: 'Dež', icon: 'rainy', color: '#64D2FF' };
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return { label: 'Sneg', icon: 'snow', color: '#FFFFFF' };
  }
  if (code >= 95) {
    return { label: 'Nevihta', icon: 'thunderstorm', color: '#BF5AF2' };
  }
  return { label: 'Spremenljivo', icon: 'cloud-outline', color: '#CCCCCC' };
}

export default function HomeScreen() {
  const router = useRouter();
  const [weatherList, setWeatherList] = useState<CityWeather[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('default');

  useEffect(() => {
    fetchWeather();
  }, []);

  async function fetchWeather(isRefresh = false) {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const latitudes = CITIES.map(c => c.latitude).join(',');
      const longitudes = CITIES.map(c => c.longitude).join(',');

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitudes}&longitude=${longitudes}&current_weather=true`;
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error('Napaka strežnika');
      }

      const data = await response.json();

      const combined: CityWeather[] = CITIES.map((city, index) => {
        const current = Array.isArray(data)
          ? data[index].current_weather
          : data.current_weather;

        return {
          ...city,
          temperature: Math.round(current.temperature),
          windspeed: current.windspeed,
          weathercode: current.weathercode,
        };
      });

      setWeatherList(combined);
    } catch {
      setError('Podatkov o vremenu ni bilo mogoče naložiti. Preverite internetno povezavo.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function cycleSortOrder() {
    setSortOrder(prev => {
      if (prev === 'default') return 'desc';
      if (prev === 'desc') return 'asc';
      return 'default';
    });
  }

  const sortLabel =
    sortOrder === 'desc'
      ? 'Temperatura ↓'
      : sortOrder === 'asc'
        ? 'Temperatura ↑'
        : 'Razvrsti: Privzeto';

  const filteredAndSortedList = weatherList
    .filter(item => {
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortOrder === 'desc') return b.temperature - a.temperature;
      if (sortOrder === 'asc') return a.temperature - b.temperature;
      return 0;
    });

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.statusText}>Nalaganje vremenskih podatkov...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Ionicons name="cloud-offline-outline" size={48} color="#ff6666" />
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={() => fetchWeather()}>
          <Text style={styles.retryButtonText}>Poskusi znova</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.controls}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color="#8E8E93" />
          <TextInput
            style={styles.searchInput}
            placeholder="Išči mesto ali regijo..."
            placeholderTextColor="#777"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#8E8E93" />
            </Pressable>
          )}
        </View>

        <Pressable style={styles.sortButton} onPress={cycleSortOrder}>
          <Ionicons name="swap-vertical" size={16} color="#fff" />
          <Text style={styles.sortButtonText}>{sortLabel}</Text>
        </Pressable>
      </View>

      <FlatList
        data={filteredAndSortedList}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchWeather(true)}
            tintColor="#fff"
            colors={['#000']}
          />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>Ni najdenih mest za «{searchQuery}».</Text>
        }
        renderItem={({ item }) => {
          const weather = getWeatherInfo(item.weathercode);

          return (
            <Pressable
              style={styles.card}
              onPress={() =>
                router.push({
                  pathname: '/explore',
                  params: {
                    name: item.name,
                    region: item.region,
                    latitude: String(item.latitude),
                    longitude: String(item.longitude),
                  },
                })
              }
            >
              <View style={styles.leftSide}>
                <View style={styles.iconBox}>
                  <Ionicons name={weather.icon} size={28} color={weather.color} />
                </View>

                <View>
                  <Text style={styles.cityName}>{item.name}</Text>
                  <Text style={styles.region}>
                    {item.region} · {weather.label}
                  </Text>
                </View>
              </View>

              <Text style={styles.temp}>{item.temperature}°C</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  centered: {
    flex: 1,
    backgroundColor: '#000',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 14,
  },
  statusText: {
    color: '#aaa',
    fontSize: 15,
  },
  errorText: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  retryButton: {
    marginTop: 6,
    backgroundColor: '#fff',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryButtonText: {
    color: '#000',
    fontWeight: '700',
    fontSize: 15,
  },
  controls: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: '#2C2C2E',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    color: '#fff',
    fontSize: 15,
  },
  sortButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1C1C1E',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 6,
  },
  sortButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    padding: 20,
    paddingTop: 12,
    gap: 12,
  },
  emptyText: {
    color: '#888',
    textAlign: 'center',
    marginTop: 30,
    fontSize: 15,
  },
  card: {
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: '#2C2C2E',
    borderRadius: 14,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftSide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  iconBox: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#222',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cityName: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  region: {
    color: '#8E8E93',
    fontSize: 13,
    marginTop: 2,
  },
  temp: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginLeft: 10,
  },
});