import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native'; // --- NEW: Import useNavigation ---
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Dimensions, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BarChart, PieChart } from 'react-native-gifted-charts';
import { fetchBranchStats } from '../../api';

// Interface for the branch statistics data
interface BranchStat {
  branch: string;
  total_members: number;
  total_attended: number;
  total_absent: number;
}

// Legend component for the new chart
const ChartLegend = ({ items }: { items: { color: string; label: string }[] }) => (
  <View style={styles.legendContainer}>
    {items.map((item, index) => (
      <View key={index} style={styles.legendItem}>
        <View style={[styles.legendColorBox, { backgroundColor: item.color }]} />
        <Text style={styles.legendText}>{item.label}</Text>
      </View>
    ))}
  </View>
);

const { width: screenWidth } = Dimensions.get('window');

// --- NEW: Helper to generate random colors for the new chart ---
const COLORS = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#F7B801', '#5F63B8', '#A063B8', '#B8639B'];
const getColor = (index: number) => COLORS[index % COLORS.length];


export default function StatsScreen() {
  const [stats, setStats] = useState<BranchStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: keyof BranchStat; direction: 'asc' | 'desc' } | null>({ key: 'branch', direction: 'asc' });
  const [focusedRegistrationIndex, setFocusedRegistrationIndex] = useState<number | null>(null);

  // Function to load data from the API
  const loadData = useCallback(async () => {
    try {
      const branchStatsData = await fetchBranchStats();
      setStats(branchStatsData);
    } catch (error) {
      console.error("Failed to load branch stats:", error);
      alert('Failed to load branch statistics. Please try again.');
    }
  }, []);

  // Initial data load
  useEffect(() => {
    const initialLoad = async () => {
      setLoading(true);
      await loadData();
      setLoading(false);
    };
    initialLoad();
  }, [loadData]);

  // Handler for pull-to-refresh
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  // Memoized and sorted data for the table
  const sortedStats = useMemo(() => {
    let sortableItems = [...stats];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableItems;
  }, [stats, sortConfig]);

  // Function to handle table header clicks for sorting
  const requestSort = (key: keyof BranchStat) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Data preparation for the gifted-charts library
  const barData = useMemo(() => {
    if (!stats || stats.length === 0) return [];
    return stats.map(stat => ({
      stacks: [
        { value: stat.total_attended, color: '#4ECDC4', borderTopLeftRadius: 5, borderTopRightRadius: 5 },
        { value: stat.total_absent, color: '#FF6B6B', borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
      ],
      label: stat.branch.substring(0, 4),
    }));
  }, [stats]);

  // Data preparation for the Overall Attendance Pie Chart
  const pieData = useMemo(() => {
    if (!stats || stats.length === 0) return [];
    const totalAttended = stats.reduce((sum, stat) => sum + stat.total_attended, 0);
    const totalAbsent = stats.reduce((sum, stat) => sum + stat.total_absent, 0);
    const total = totalAttended + totalAbsent;

    if (total === 0) return [];

    return [
      { value: totalAttended, color: '#4ECDC4', text: `${((totalAttended / total) * 100).toFixed(0)}%`, label: 'Attended' },
      { value: totalAbsent, color: '#FF6B6B', text: `${((totalAbsent / total) * 100).toFixed(0)}%`, label: 'Absent' },
    ].filter(item => item.value > 0);
  }, [stats]);

  // --- NEW: Data for the branch registration distribution pie chart ---
  const registrationPieData = useMemo(() => {
    if (!stats || stats.length === 0) return [];
    const totalMembers = stats.reduce((sum, stat) => sum + stat.total_members, 0);
    if (totalMembers === 0) return [];

    return stats.map((stat, index) => ({
      value: stat.total_members,
      color: getColor(index),
      text: `${((stat.total_members / totalMembers) * 100).toFixed(0)}%`,
      label: stat.branch,
    })).filter(item => item.value > 0);
  }, [stats]);


  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#4ECDC4" /></View>;
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
    >
      <View style={styles.header}>
        <Text style={styles.title}>Event Statistics</Text>
      </View>

      {/* Overall Attendance Pie Chart Section */}
      <View style={styles.chartContainer}>
        <Text style={styles.sectionTitle}>Overall Attendance</Text>
        {pieData.length > 0 ? (
          <>
            <PieChart
              data={pieData}
              donut
              showText
              textColor="black"
              radius={90}
              textSize={16}
              focusOnPress
              textBackgroundRadius={18}
              textBackgroundColor="white"
              fontWeight="bold"
            />
            <ChartLegend items={pieData.map(p => ({ color: p.color, label: p.label || '' }))} />
          </>
        ) : (
          <Text style={styles.emptyChartText}>No data available for chart.</Text>
        )}
      </View>

      {/* Branch-wise Chart Slider */}
      <View style={styles.sliderSectionContainer}>
        <Text style={styles.sectionTitle}>Branch-wise Breakdown</Text>
        {stats.length > 0 ? (
          <ScrollView
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.slider}
          >
            {/* --- NEW: Slide for Registration Distribution --- */}
            <View style={styles.slide}>
              <View style={styles.chartContainer}>
                <Text style={styles.slideTitle}>Registration by Branch</Text>
                {registrationPieData.length > 0 ? (
                  <>
                    <PieChart
                    data={registrationPieData}
                    donut
                    radius={70}
                    focusOnPress
                    onPress={(item: any, index: number) => {
                      // A little change here to toggle focus
                      setFocusedRegistrationIndex(index === focusedRegistrationIndex ? null : index);
                    }}
                    centerLabelComponent={() => {
                      // Check if a slice is focused
                      if (focusedRegistrationIndex !== null && registrationPieData[focusedRegistrationIndex]) {
                        const focusedItem = registrationPieData[focusedRegistrationIndex];
                        return (
                          <View style={{ alignItems: 'center' }}>
                            <Text style={{ fontSize: 24, fontWeight: 'bold', color: 'black' }}>
                              {focusedItem.text}
                            </Text>
                            <Text style={{ fontSize: 16, color: focusedItem.color, marginTop: 5 }}>
                              {focusedItem.label}
                            </Text>
                          </View>
                        );
                      }
                      // Default label when no slice is focused
                      return (
                        <View style={{ alignItems: 'center' }}>
                          <Text style={{ fontSize: 16, fontWeight: 'bold', color: 'black' }}>
                            Registrations
                          </Text>
                        </View>
                      );
                    }}
                  />
                    <ChartLegend items={registrationPieData.map(p => ({ color: p.color, label: p.label || '' }))} />
                  </>
                ) : (
                  <Text style={styles.emptyChartText}>No registration data.</Text>
                )}
              </View>
            </View>

            {/* Slides for individual branch attendance */}
            {stats.map((stat, index) => {
              const total = stat.total_attended + stat.total_absent;
              const branchPieData = total > 0 ? [
                { value: stat.total_attended, color: '#4ECDC4', text: `${((stat.total_attended / total) * 100).toFixed(0)}%`, label: 'Attended' },
                { value: stat.total_absent, color: '#FF6B6B', text: `${((stat.total_absent / total) * 100).toFixed(0)}%`, label: 'Absent' },
              ].filter(item => item.value > 0) : [];

              return (
                <View key={index} style={styles.slide}>
                  <View style={styles.chartContainer}>
                    <Text style={styles.slideTitle}>{stat.branch} Attendance</Text>
                    {branchPieData.length > 0 ? (
                      <>
                        <PieChart
                          data={branchPieData}
                          donut
                          showText
                          textColor="black"
                          radius={70}
                          textSize={14}
                          focusOnPress
                          textBackgroundRadius={15}
                          textBackgroundColor="white"
                          fontWeight="bold"
                        />
                        <ChartLegend items={branchPieData.map(p => ({ color: p.color, label: p.label || '' }))} />
                      </>
                    ) : (
                      <Text style={styles.emptyChartText}>No attendance data.</Text>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <View style={styles.chartContainer}>
            <Text style={styles.emptyChartText}>No branch data available.</Text>
          </View>
        )}
      </View>

      {/* Table Section */}
      <View style={styles.tableContainer}>
        <Text style={styles.sectionTitle}>Detailed Breakdown</Text>
        {/* Table Header */}
        <View style={styles.tableHeader}>
          <TouchableOpacity style={styles.headerCell} onPress={() => requestSort('branch')}>
            <Text style={styles.headerText}>Branch</Text>
            {sortConfig?.key === 'branch' && <Ionicons name={sortConfig.direction === 'asc' ? 'caret-up' : 'caret-down'} size={14} color="#fff" />}
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerCell} onPress={() => requestSort('total_members')}>
            <Text style={styles.headerText}>Total</Text>
             {sortConfig?.key === 'total_members' && <Ionicons name={sortConfig.direction === 'asc' ? 'caret-up' : 'caret-down'} size={14} color="#fff" />}
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerCell} onPress={() => requestSort('total_attended')}>
            <Text style={styles.headerText}>Attended</Text>
             {sortConfig?.key === 'total_attended' && <Ionicons name={sortConfig.direction === 'asc' ? 'caret-up' : 'caret-down'} size={14} color="#fff" />}
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerCell} onPress={() => requestSort('total_absent')}>
            <Text style={styles.headerText}>Absent</Text>
             {sortConfig?.key === 'total_absent' && <Ionicons name={sortConfig.direction === 'asc' ? 'caret-up' : 'caret-down'} size={14} color="#fff" />}
          </TouchableOpacity>
        </View>
        {/* Table Body */}
        {sortedStats.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={[styles.tableRow, index % 2 === 1 ? styles.rowOdd : {}]}
          >
            <Text style={[styles.cellText, styles.branchCell]}>{item.branch}</Text>
            <Text style={styles.cellText}>{item.total_members}</Text>
            <Text style={[styles.cellText, styles.attendedCell]}>{item.total_attended}</Text>
            <Text style={[styles.cellText, styles.absentCell]}>{item.total_absent}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Bar Chart Section */}
      <View style={styles.chartContainer}>
        <Text style={styles.sectionTitle}>Branch Comparison</Text>
        {barData.length > 0 ? (
          <>
            <BarChart
              stackData={barData}
              barWidth={35}
              spacing={25}
              noOfSections={5}
              yAxisTextStyle={{ color: 'lightgray' }}
              xAxisLabelTextStyle={{ color: 'lightgray' }}
              xAxisColor="lightgray"
              yAxisColor="lightgray"
              rulesColor="lightgray"
              rulesType="dashed"
              isAnimated
            />
            <ChartLegend items={[{ color: '#4ECDC4', label: 'Attended' }, { color: '#FF6B6B', label: 'Absent' }]} />
          </>
        ) : (
          <Text style={styles.emptyChartText}>No data available for chart.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1A1A2E',
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1A1A2E',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 15,
    paddingHorizontal: 20,
  },
  chartContainer: {
    marginHorizontal: 20,
    padding: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 15,
    marginBottom: 20,
    alignItems: 'center',
  },
  emptyChartText: {
    color: 'lightgray',
    padding: 20,
  },
  legendContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap', // --- UPDATED: Allow legend items to wrap ---
    marginTop: 20,
    gap: 15, // --- UPDATED: Adjusted gap ---
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendColorBox: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 8,
  },
  legendText: {
    color: 'white',
    fontSize: 14,
  },
  tableContainer: {
    marginHorizontal: 20,
    marginBottom: 40,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    paddingVertical: 12,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  headerCell: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  headerText: {
    color: '#1A1A2E',
    fontWeight: 'bold',
    fontSize: 14,
    marginRight: 4,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#3a3a5a',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  rowOdd: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  cellText: {
    flex: 1,
    color: '#fff',
    textAlign: 'center',
    fontSize: 15,
  },
  branchCell: {
    textAlign: 'left',
    paddingLeft: 10,
    fontWeight: '600',
  },
  attendedCell: {
    color: '#4ECDC4',
    fontWeight: 'bold',
  },
  absentCell: {
    color: '#FF6B6B',
    fontWeight: 'bold',
  },
  sliderSectionContainer: {
    marginBottom: 20,
  },
  slider: {
    flexDirection: 'row',
  },
  slide: {
    width: screenWidth,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  slideTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center', // --- NEW: Center title ---
  },
  pieCenterLabel: {
    color: 'white',
    fontSize: 14,
    textAlign: 'center',
  },
  pieCenterLabelValue: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
});
