import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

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

export default function HomeScreen() {
  const router = useRouter();
  const [weatherList, setWeatherList] = useState<CityWeather[]>([]);

  useEffect(() => {
    fetchWeather();
  }, []);

  async function fetchWeather() {
    try {
      const latitudes = CITIES.map(c => c.latitude).join(',');
      const longitudes = CITIES.map(c => c.longitude).join(',');

      const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitudes}&longitude=${longitudes}&current_weather=true`;
      const response = await fetch(url);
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
    } catch (error) {
      console.log('Napaka pri pridobivanju vremena:', error);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Mesta v Sloveniji</Text>

      {weatherList.map(item => (
        <Pressable
          key={item.id}
          style={styles.card}
          onPress={() => router.push('/explore')}
        >
          <View>
            <Text style={styles.cityName}>{item.name}</Text>
            <Text style={styles.region}>{item.region}</Text>
          </View>
          <Text style={styles.temp}>{item.temperature}°C</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  content: {
    padding: 20,
    gap: 12,
  },
  heading: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cityName: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
  },
  region: {
    color: '#888',
    fontSize: 13,
    marginTop: 2,
  },
  temp: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
  },
});