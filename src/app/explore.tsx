import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type DetailedWeather = {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  pressure: number;
  weatherCode: number;
  daily: {
    date: string;
    weatherCode: number;
    maxTemp: number;
    minTemp: number;
  }[];
};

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
    return { label: 'Olačno', icon: 'cloudy', color: '#A0A0A5' };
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

function formatSlovenianDate(dateStr: string) {
  const date = new Date(dateStr + 'T12:00:00');
  const days = ['Ned', 'Pon', 'Tor', 'Sre', 'Čet', 'Pet', 'Sob'];
  const dayName = days[date.getDay()];
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${dayName}, ${day}.${month}.`;
}

export default function DetailsScreen() {
  const params = useLocalSearchParams<{
    name?: string;
    region?: string;
    latitude?: string;
    longitude?: string;
  }>();

  const cityName = params.name || 'Ljubljana';
  const regionName = params.region || 'Slovenija';
  const latitude = params.latitude || '46.0569';
  const longitude = params.longitude || '14.5058';

  const [details, setDetails] = useState<DetailedWeather | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCityDetails();
  }, [latitude, longitude]);

  async function fetchCityDetails() {
    try {
      setLoading(true);
      setError(null);

      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error('Napaka strežnika');
      }

      const data = await response.json();

      const dailyForecast = data.daily.time.map((date: string, idx: number) => ({
        date,
        weatherCode: data.daily.weather_code[idx],
        maxTemp: Math.round(data.daily.temperature_2m_max[idx]),
        minTemp: Math.round(data.daily.temperature_2m_min[idx]),
      }));

      setDetails({
        temperature: Math.round(data.current.temperature_2m),
        apparentTemperature: Math.round(data.current.apparent_temperature),
        humidity: data.current.relative_humidity_2m,
        windSpeed: Math.round(data.current.wind_speed_10m),
        pressure: Math.round(data.current.surface_pressure),
        weatherCode: data.current.weather_code,
        daily: dailyForecast,
      });
    } catch {
      setError('Podrobnih podatkov ni bilo mogoče naložiti.');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.statusText}>Nalaganje napovedi za{cityName}...</Text>
      </View>
    );
  }

  if (error || !details) {
    return (
      <View style={styles.centered}>
        <Ionicons name="cloud-offline-outline" size={48} color="#ff6666" />
        <Text style={styles.errorText}>{error}</Text>
        <Pressable style={styles.retryButton} onPress={fetchCityDetails}>
          <Text style={styles.retryButtonText}>Poskusi znova</Text>
        </Pressable>
      </View>
    );
  }

  const currentWeather = getWeatherInfo(details.weatherCode);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.heroCard}>
        <Text style={styles.cityTitle}>{cityName}</Text>
        <Text style={styles.regionSubtitle}>{regionName}</Text>

        <View style={styles.mainWeatherRow}>
          <Ionicons
            name={currentWeather.icon}
            size={64}
            color={currentWeather.color}
          />
          <Text style={styles.bigTemp}>{details.temperature}°C</Text>
        </View>

        <Text style={styles.conditionLabel}>{currentWeather.label}</Text>
        <Text style={styles.feelsLike}>
          Občutek kot {details.apparentTemperature}°C
        </Text>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metricBox}>
          <Ionicons name="water-outline" size={22} color="#64D2FF" />
          <Text style={styles.metricValue}>{details.humidity}%</Text>
          <Text style={styles.metricLabel}>Vlažnost</Text>
        </View>

        <View style={styles.metricBox}>
          <Ionicons name="speedometer-outline" size={22} color="#30D158" />
          <Text style={styles.metricValue}>{details.windSpeed} km/h</Text>
          <Text style={styles.metricLabel}>Veter</Text>
        </View>

        <View style={styles.metricBox}>
          <Ionicons name="compass-outline" size={22} color="#FF9F0A" />
          <Text style={styles.metricValue}>{details.pressure} hPa</Text>
          <Text style={styles.metricLabel}>Tlak</Text>
        </View>
      </View>

      <View style={styles.forecastSection}>
        <Text style={styles.sectionTitle}>7-dnevna napoved</Text>

        {details.daily.map(day => {
          const dayWeather = getWeatherInfo(day.weatherCode);

          return (
            <View key={day.date} style={styles.dayRow}>
              <Text style={styles.dayDate}>{formatSlovenianDate(day.date)}</Text>

              <View style={styles.dayCondition}>
                <Ionicons
                  name={dayWeather.icon}
                  size={20}
                  color={dayWeather.color}
                />
                <Text style={styles.dayLabel}>{dayWeather.label}</Text>
              </View>

              <Text style={styles.dayTemps}>
                <Text style={styles.minTemp}>{day.minTemp}°</Text> / {day.maxTemp}°
              </Text>
            </View>
          );
        })}
      </View>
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
    gap: 18,
    paddingBottom: 40,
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
  heroCard: {
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: '#2C2C2E',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 6,
  },
  cityTitle: {
    color: '#fff',
    fontSize: 28,
    fontWeight: '700',
  },
  regionSubtitle: {
    color: '#8E8E93',
    fontSize: 14,
    marginBottom: 8,
  },
  mainWeatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginVertical: 4,
  },
  bigTemp: {
    color: '#fff',
    fontSize: 52,
    fontWeight: '700',
  },
  conditionLabel: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  feelsLike: {
    color: '#8E8E93',
    fontSize: 14,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metricBox: {
    flex: 1,
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: '#2C2C2E',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 6,
  },
  metricValue: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  metricLabel: {
    color: '#8E8E93',
    fontSize: 12,
  },
  forecastSection: {
    backgroundColor: '#151515',
    borderWidth: 1,
    borderColor: '#2C2C2E',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: '#242426',
  },
  dayDate: {
    color: '#fff',
    fontSize: 14,
    width: 90,
  },
  dayCondition: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dayLabel: {
    color: '#ccc',
    fontSize: 14,
  },
  dayTemps: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  minTemp: {
    color: '#8E8E93',
    fontWeight: '400',
  },
});