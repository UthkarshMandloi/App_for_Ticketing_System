import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Dimensions, RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts'; // --- UPDATED: Switched to a modern chart library ---
import { fetchBranchStats } from '../api'; // Import the new function

// Interface for the branch statistics data
interface BranchStat {
  branch: string;
  total_members: number;
  total_attended: number;
  total_absent: number;
}

// --- NEW: Legend component for the new chart ---
const ChartLegend = () => (
  <View style={styles.legendContainer}>
    <View style={styles.legendItem}>
      <View style={[styles.legendColorBox, { backgroundColor: '#4ECDC4' }]} />
      <Text style={styles.legendText}>Attended</Text>
    </View>
    <View style={styles.legendItem}>
      <View style={[styles.legendColorBox, { backgroundColor: '#FF6B6B' }]} />
      <Text style={styles.legendText}>Absent</Text>
    </View>
  </View>
);

export default function StatsScreen() {
  const [stats, setStats] = useState<BranchStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: keyof BranchStat; direction: 'asc' | 'desc' } | null>({ key: 'branch', direction: 'asc' });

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

  // --- UPDATED: Data preparation for the new gifted-charts library ---
  const barData = useMemo(() => {
    if (!stats || stats.length === 0) return [];
    return stats.map(stat => ({
      stacks: [
        { value: stat.total_attended, color: '#4ECDC4', borderTopLeftRadius: 5, borderTopRightRadius: 5 },
        { value: stat.total_absent, color: '#FF6B6B', borderBottomLeftRadius: 5, borderBottomRightRadius: 5 },
      ],
      label: stat.branch.substring(0, 4), // Using 4 chars for better readability
    }));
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
        <Text style={styles.title}>Branch Statistics</Text>
      </View>

      {/* Bar Chart Section */}
      <View style={styles.chartContainer}>
        <Text style={styles.sectionTitle}>Attendance Overview</Text>
        {/* --- UPDATED: Replaced with the new BarChart component --- */}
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
            <ChartLegend />
          </>
        ) : (
          <Text style={styles.emptyChartText}>No data available for chart.</Text>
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
          <TouchableOpacity key={index} style={[styles.tableRow, index % 2 === 1 ? styles.rowOdd : {}]}>
            <Text style={[styles.cellText, styles.branchCell]}>{item.branch}</Text>
            <Text style={styles.cellText}>{item.total_members}</Text>
            <Text style={[styles.cellText, styles.attendedCell]}>{item.total_attended}</Text>
            <Text style={[styles.cellText, styles.absentCell]}>{item.total_absent}</Text>
          </TouchableOpacity>
        ))}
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
    marginTop: 20,
    gap: 20,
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
});
