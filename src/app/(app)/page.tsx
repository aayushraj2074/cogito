'use client';

import Link from 'next/link';
import useSWR from 'swr';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Entry } from '@/lib/definitions';
import { Loader2, Plus, BookText, Smile, Meh, Frown } from 'lucide-react';
import { format, subDays, parseISO } from 'date-fns';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, XAxis, YAxis, Tooltip, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';
import { ChartTooltipContent } from '@/components/ui/chart';

const fetcher = (url: string) => fetch(url).then((res) => res.json());

function MoodIcon({ mood }: { mood: number }) {
  if (mood > 7) return <Smile className="h-5 w-5 text-green-500" />;
  if (mood > 4) return <Meh className="h-5 w-5 text-yellow-500" />;
  return <Frown className="h-5 w-5 text-red-500" />;
}

const processChartData = (entries: Entry[] | undefined) => {
    if (!entries || entries.length === 0) return { moodData: [], countData: [], moodDistribution: [] };
    
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i)).reverse();
    
    const moodData = last7Days.map(date => {
        const dateString = format(date, 'yyyy-MM-dd');
        const entriesForDay = entries.filter(entry => format(parseISO(entry.createdAt), 'yyyy-MM-dd') === dateString);
        const avgMood = entriesForDay.length > 0
            ? entriesForDay.reduce((acc, entry) => acc + entry.mood, 0) / entriesForDay.length
            : 0; // Use 0 for days with no entries
        return {
            date: format(date, 'MMM d'),
            mood: avgMood,
        };
    });

    const countData = last7Days.map(date => {
        const dateString = format(date, 'yyyy-MM-dd');
        const count = entries.filter(entry => format(parseISO(entry.createdAt), 'yyyy-MM-dd') === dateString).length;
        return {
            date: format(date, 'MMM d'),
            entries: count,
        };
    });

    const moodDistribution = [
        { name: 'Happy (8-10)', value: entries.filter(e => e.mood > 7).length, color: 'hsl(var(--chart-2))' },
        { name: 'Neutral (5-7)', value: entries.filter(e => e.mood >= 5 && e.mood <= 7).length, color: 'hsl(var(--chart-4))' },
        { name: 'Sad (1-4)', value: entries.filter(e => e.mood < 5).length, color: 'hsl(var(--chart-1))' },
    ].filter(d => d.value > 0);

    return { moodData, countData, moodDistribution };
};


export default function DashboardPage() {
  const { data: entries, error, isLoading } = useSWR<Entry[]>('/api/entries', fetcher);
  
  const { moodData, countData, moodDistribution } = processChartData(entries);

  if (isLoading) {
    return (
        <div className="flex justify-center items-center h-full">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
        </div>
    );
  }
  if (error) return <p className="text-destructive">Failed to load dashboard data.</p>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">A quick glance at your recent thoughts and mood.</p>
        </div>
        <div className="flex items-center space-x-2">
          <Link href="/diary">
            <Button className="bg-gradient-to-r from-primary to-accent text-primary-foreground">
              <Plus className="mr-2 h-4 w-4" />
              New Entry
            </Button>
          </Link>
        </div>
      </div>
      
      {!entries || entries.length === 0 ? (
         <div className="text-center py-20 border-2 border-dashed rounded-lg">
             <BookText className="mx-auto h-12 w-12 text-gray-400" />
             <h3 className="mt-2 text-sm font-medium text-gray-900">No entries yet</h3>
             <p className="mt-1 text-sm text-gray-500">Your interactive dashboard will appear here once you add entries.</p>
             <div className="mt-6">
                 <Link href="/diary">
                     <Button>
                         <Plus className="-ml-1 mr-2 h-5 w-5" />
                         New Entry
                     </Button>
                 </Link>
             </div>
         </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            <Card className="lg:col-span-2">
                <CardHeader>
                    <CardTitle>Mood Over Last 7 Days</CardTitle>
                    <CardDescription>Average mood rating per day.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                        <AreaChart data={moodData}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis domain={[1, 10]} />
                            <Tooltip content={<ChartTooltipContent />} />
                            <defs>
                                <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <Area type="monotone" dataKey="mood" stroke="hsl(var(--primary))" fill="url(#moodGradient)" strokeWidth={2} />
                        </AreaChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle>Mood Distribution</CardTitle>
                    <CardDescription>A breakdown of your moods.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                         <PieChart>
                            <Tooltip content={<ChartTooltipContent hideLabel />} />
                            <Pie
                                data={moodDistribution}
                                dataKey="value"
                                nameKey="name"
                                cx="50%"
                                cy="50%"
                                outerRadius={100}
                                labelLine={false}
                                label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                                    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                    const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
                                    const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));
                                    return (
                                    <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central">
                                        {`${(percent * 100).toFixed(0)}%`}
                                    </text>
                                    );
                                }}
                            >
                                {moodDistribution.map((entry) => (
                                    <Cell key={`cell-${entry.name}`} fill={entry.color} />
                                ))}
                            </Pie>
                        </PieChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>

            <Card className="lg:col-span-3">
                <CardHeader>
                    <CardTitle>Recent Entries</CardTitle>
                    <CardDescription>Your last few diary entries.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {entries.slice(0, 5).map((entry) => (
                        <Link href={`/diary?id=${entry.id}`} key={entry.id}>
                            <div className="flex items-center justify-between p-3 -mx-3 rounded-lg hover:bg-secondary transition-colors">
                                <div className="flex items-center gap-4">
                                    <MoodIcon mood={entry.mood} />
                                    <div>
                                    <p className="font-semibold">{entry.title}</p>
                                    <p className="text-sm text-muted-foreground truncate max-w-md">
                                        {entry.content}
                                    </p>
                                    </div>
                                </div>
                                <p className="text-sm text-muted-foreground whitespace-nowrap">
                                    {new Date(entry.updatedAt).toLocaleDateString()}
                                </p>
                            </div>
                        </Link>
                        ))}
                    </div>
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}
