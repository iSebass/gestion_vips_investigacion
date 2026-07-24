'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/Card';
import { api } from '@/lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Briefcase, FileText, DollarSign, Users, Loader2 } from 'lucide-react';

const COLORS = ['#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#d946ef', '#f43f5e', '#f97316', '#eab308', '#22c55e', '#14b8a6'];

export function ReportesClient({ initialData }: { initialData: any }) {
  if (!initialData) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-slate-500">
        <p>No se pudo cargar la información del dashboard.</p>
      </div>
    );
  }

  const { kpis, proyectos_por_facultad, productos_por_tipologia } = initialData;

  // Format currency
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="space-y-8">
      {/* KPIs Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="border-l-4 border-l-blue-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total Proyectos</p>
                <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{kpis.total_proyectos}</h3>
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded-full">
                <Briefcase className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>
        
        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Presupuesto Global</p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{formatCurrency(kpis.presupuesto_global)}</h3>
              </div>
              <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-full">
                <DollarSign className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Total Productos</p>
                <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{kpis.total_productos}</h3>
              </div>
              <div className="p-3 bg-purple-100 dark:bg-purple-900/30 rounded-full">
                <FileText className="h-6 w-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 mb-1">Investigadores</p>
                <h3 className="text-3xl font-bold text-slate-900 dark:text-white">{kpis.total_investigadores}</h3>
              </div>
              <div className="p-3 bg-amber-100 dark:bg-amber-900/30 rounded-full">
                <Users className="h-6 w-6 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="h-[450px] flex flex-col">
          <CardHeader>
            <CardTitle>Proyectos por Facultad</CardTitle>
            <CardDescription>Distribución de proyectos institucionales por facultad líder.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 pb-6">
            {proyectos_por_facultad.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={proyectos_por_facultad} margin={{ top: 20, right: 30, left: 20, bottom: 60 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="nombre" 
                    angle={-45} 
                    textAnchor="end"
                    tick={{ fill: '#64748b', fontSize: 12 }}
                    interval={0}
                    height={80}
                  />
                  <YAxis tick={{ fill: '#64748b' }} allowDecimals={false} />
                  <RechartsTooltip 
                    cursor={{ fill: 'rgba(241, 245, 249, 0.4)' }}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Bar dataKey="cantidad" name="Proyectos" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={60} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">No hay datos disponibles</div>
            )}
          </CardContent>
        </Card>

        <Card className="h-[450px] flex flex-col">
          <CardHeader>
            <CardTitle>Productos por Tipología</CardTitle>
            <CardDescription>Distribución de los productos de investigación.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 pb-6">
            {productos_por_tipologia.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={productos_por_tipologia}
                    cx="50%"
                    cy="45%"
                    labelLine={false}
                    outerRadius={120}
                    innerRadius={60}
                    fill="#8884d8"
                    dataKey="cantidad"
                    nameKey="nombre"
                    label={({ nombre, percent }) => `${nombre} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {productos_por_tipologia.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">No hay datos disponibles</div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
