'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { Entry } from '@/lib/definitions';
import { Loader2, Plus, BookText, Smile, Meh, Frown, Quote } from 'lucide-react';
import { format, subDays, parseISO } from 'date-fns';
import { Area, AreaChart, Pie, PieChart, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, ChartLegend, ChartLegendContent } from '@/components/ui/chart';
import { useCollection, useFirebase, useUser, useMemoFirebase } from '@/firebase';
import { collection, query, where, orderBy, Timestamp } from 'firebase/firestore';
import { Progress } from '@/components/ui/progress';

function MoodIcon({ mood }: { mood: number }) {
  if (mood > 7) return <Smile className="h-5 w-5 text-green-500" />;
  if (mood > 4) return <Meh className="h-5 w-5 text-yellow-500" />;
  return <Frown className="h-5 w-5 text-red-500" />;
}

// Helper function to convert various date formats to a Date object
function toDate(dateValue: string | Timestamp | Date | undefined): Date | null {
  if (!dateValue) return null;
  if (dateValue instanceof Timestamp) {
    return dateValue.toDate();
  }
  if (typeof dateValue === 'string') {
    return parseISO(dateValue);
  }
  if (dateValue instanceof Date) {
    return dateValue;
  }
  return null;
}

const getMoodQuote = (score: number | null) => {
    if (score === null) {
        return { quote: "Start writing to discover your mood.", author: "Cogito" };
    }
    if (score > 7) {
        return { quote: "The secret of being happy is accepting where you are in life and making the most out of every day.", author: "Unknown" };
    }
    if (score > 4) {
        return { quote: "The best way to predict the future is to create it.", author: "Peter Drucker" };
    }
    return { quote: "Even the darkest night will end and the sun will rise.", author: "Victor Hugo" };
}


const processChartData = (entries: Entry[] | undefined) => {
    if (!entries || entries.length === 0) return { moodData: [], moodDistribution: [], cumulativeMood: null };
    
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(new Date(), i)).reverse();
    
    const moodData = last7Days.map(date => {
        const dateString = format(date, 'yyyy-MM-dd');
        const entriesForDay = entries.filter(entry => {
            const entryDate = toDate(entry.createdAt);
            return entryDate && format(entryDate, 'yyyy-MM-dd') === dateString;
        });
        const avgMood = entriesForDay.length > 0
            ? entriesForDay.reduce((acc, entry) => acc + entry.mood, 0) / entriesForDay.length
            : 0;
        return {
            date: format(date, 'MMM d'),
            mood: avgMood,
        };
    });

    const moodDistribution = [
        { name: 'Happy (8-10)', value: entries.filter(e => e.mood > 7).length, color: 'hsl(var(--chart-2))' },
        { name: 'Neutral (5-7)', value: entries.filter(e => e.mood >= 5 && e.mood <= 7).length, color: 'hsl(var(--chart-4))' },
        { name: 'Sad (1-4)', value: entries.filter(e => e.mood < 5).length, color: 'hsl(var(--chart-1))' },
    ].filter(d => d.value > 0);

    const cumulativeMood = entries.reduce((acc, entry) => acc + entry.mood, 0) / entries.length;

    return { moodData, moodDistribution, cumulativeMood };
};


export default function DashboardPage() {
  const { user } = useUser();
  const { firestore } = useFirebase();

  const entriesQuery = useMemoFirebase(() => 
    firestore && user ? query(collection(firestore, 'users', user.uid, 'entries'), orderBy('createdAt', 'desc')) : null,
  [firestore, user]);

  const { data: entries, error, isLoading } = useCollection<Entry>(entriesQuery);
  
  const { moodData, moodDistribution, cumulativeMood } = processChartData(entries || undefined);
  const { quote, author } = getMoodQuote(cumulativeMood);

  const moodDistributionConfig = {
    happy: {
      label: "Happy (8-10)",
      color: "hsl(var(--chart-2))",
    },
    neutral: {
      label: "Neutral (5-7)",
      color: "hsl(var(--chart-4))",
    },
    sad: {
      label: "Sad (1-4)",
      color: "hsl(var(--chart-1))",
    },
  };

  const moodTrendConfig = {
    mood: {
      label: "Mood",
      color: "hsl(var(--primary))",
    }
  }

  if (isLoading) {
    return (
        <div className="flex justify-center items-center h-full">
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
        </div>
    );
  }
  if (error) return <div className="text-destructive">Failed to load dashboard data. Please check your connection and permissions.</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between space-y-2">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <div className="text-muted-foreground">A quick glance at your recent thoughts and mood.</div>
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
             <div className="mt-1 text-sm text-gray-500">Your interactive dashboard will appear here once you add entries.</div>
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
                    <CardDescription>Average mood rating per day. (0 means no entry)</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer config={moodTrendConfig} className="min-h-[200px] w-full">
                        <AreaChart
                            accessibilityLayer
                            data={moodData}
                            margin={{
                                left: 12,
                                right: 12,
                            }}
                        >
                            <CartesianGrid vertical={false} />
                            <XAxis
                                dataKey="date"
                                tickLine={false}
                                axisLine={false}
                                tickMargin={8}
                            />
                            <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} tickLine={false} axisLine={false} />
                            <ChartTooltip
                                cursor={false}
                                content={<ChartTooltipContent indicator="line" />}
                            />
                            <defs>
                                <linearGradient id="moodGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="var(--color-mood)" stopOpacity={0.8}/>
                                    <stop offset="95%" stopColor="var(--color-mood)" stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <Area dataKey="mood" type="monotone" fill="url(#moodGradient)" stroke="var(--color-mood)" stackId="a" />
                        </AreaChart>
                    </ChartContainer>
                </CardContent>
            </Card>

             <Card>
                <CardHeader>
                    <CardTitle>Mood Distribution</CardTitle>
                    <CardDescription>A breakdown of your moods.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ChartContainer
                      config={moodDistributionConfig}
                      className="mx-auto aspect-square max-h-[300px]"
                    >
                      <PieChart>
                        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                        <Pie
                          data={moodDistribution}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          labelLine={false}
                          label={({
                            cx,
                            cy,
                            midAngle,
                            innerRadius,
                            outerRadius,
                            percent,
                          }) => {
                            const radius =
                              innerRadius + (outerRadius - innerRadius) * 0.5
                            const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180))
                            const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180))

                            return (
                              <text
                                x={x}
                                y={y}
                                fill="white"
                                textAnchor="middle"
                                dominantBaseline="central"
                              >
                                {`${(percent * 100).toFixed(0)}%`}
                              </text>
                            )
                          }}
                        >
                          {moodDistribution.map((entry) => (
                            <Cell key={`cell-${entry.name}`} fill={entry.color} />
                          ))}
                        </Pie>
                         <ChartLegend
                            content={<ChartLegendContent nameKey="name" />}
                            className="-mt-4"
                        />
                      </PieChart>
                    </ChartContainer>
                </CardContent>
            </Card>

            <Card className="lg:col-span-3">
                <CardHeader>
                    <CardTitle>Overall Mood</CardTitle>
                    <CardDescription>Your cumulative mood score based on all entries.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="flex-1 space-y-2">
                             <div className="flex justify-between text-sm text-muted-foreground">
                                <span>Feeling Low</span>
                                <span>Feeling Great</span>
                            </div>
                            <Progress value={cumulativeMood ? cumulativeMood * 10 : 50} className="h-3" />
                        </div>
                        <div className="font-bold text-3xl text-right w-20">
                            {cumulativeMood ? cumulativeMood.toFixed(1) : '-'}<span className="text-lg text-muted-foreground">/10</span>
                        </div>
                    </div>
                    <blockquote className="border-l-4 pl-4 italic text-muted-foreground space-y-2">
                        <p>"{quote}"</p>
                        <footer className="text-sm not-italic">- {author}</footer>
                    </blockquote>
                </CardContent>
            </Card>

            <Card className="lg:col-span-3">
                <CardHeader>
                    <CardTitle>Recent Entries</CardTitle>
                    <CardDescription>Your last few diary entries.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {entries.slice(0, 5).map((entry) => {
                          const entryDate = toDate(entry.createdAt);
                          return (
                            <Link href={`/diary?id=${entry.id}`} key={entry.id}>
                                <div className="flex items-center justify-between p-3 -mx-3 rounded-lg hover:bg-secondary transition-colors">
                                    <div className="flex items-center gap-4">
                                        <MoodIcon mood={entry.mood} />
                                        <div>
                                        <div className="font-semibold">{entry.title}</div>
                                        <div className="text-sm text-muted-foreground truncate max-w-md">
                                            {entry.content}
                                        </div>
                                        </div>
                                    </div>
                                    <div className="text-sm text-muted-foreground whitespace-nowrap">
                                        {entryDate ? entryDate.toLocaleDateString() : ''}
                                    </div>
                                </div>
                            </Link>
                          );
                        })}
                    </div>
                </CardContent>
            </Card>
        </div>
      )}
    </div>
  );
}

    