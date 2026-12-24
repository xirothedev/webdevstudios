/**
 * Copyright (c) 2026 Xiro The Dev <lethanhtrung.trungle@gmail.com>
 *
 * Source Available License
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to:
 * - View and study the Software for educational purposes
 * - Fork this repository on GitHub for personal reference
 * - Share links to this repository
 *
 * THE FOLLOWING ARE PROHIBITED:
 * - Using the Software in production or commercial applications
 * - Copying substantial portions of the Software into other projects
 * - Distributing modified versions of the Software
 * - Removing or altering copyright notices
 *
 * For commercial licensing or usage permissions, contact: lethanhtrung.trungle@gmail.com
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
 */

'use client';

import { isValidElement } from 'react';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const toReactNode = (value: unknown): React.ReactNode => {
  if (typeof value === 'string' || typeof value === 'number' || isValidElement(value)) {
    return value;
  }
  return null;
};

interface DataTableProps<T extends { id: string }> {
  columns: Array<{
    id: string;
    label: string;
    accessor?: string | ((row: T) => React.ReactNode);
  }>;
  data: T[];
  visibleColumns: string[];
  isLoading?: boolean;
  emptyMessage?: string;
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  visibleColumns,
  isLoading = false,
  emptyMessage = 'No data available',
}: DataTableProps<T>) {
  const visibleColumnsData = columns.filter((col) => visibleColumns.includes(col.id));

  if (isLoading) {
    return (
      <div className="border-wds-accent/30 bg-wds-background rounded-2xl border p-8 text-center">
        <div className="text-wds-text/70">Đang tải...</div>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="border-wds-accent/30 bg-wds-background rounded-2xl border p-8 text-center">
        <div className="text-wds-text/70">{emptyMessage}</div>
      </div>
    );
  }

  return (
    <div className="border-wds-accent/30 bg-wds-background shadow-wds-accent/10 rounded-2xl border">
      <Table>
        <TableHeader>
          <TableRow className="border-wds-accent/20 hover:bg-wds-accent/5">
            {visibleColumnsData.map((column) => (
              <TableHead key={column.id} className="text-wds-text font-semibold">
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row) => {
            // Columns address rows dynamically; this is the one adapter boundary
            // where a typed row is read as a record.
            const rowRecord = row as Record<string, unknown>;
            return (
              <TableRow
                key={row.id}
                className="border-wds-accent/20 hover:bg-wds-accent/10 transition-colors"
              >
                {visibleColumnsData.map((column) => (
                  <TableCell key={column.id} className="text-wds-text/90">
                    {column.accessor
                      ? typeof column.accessor === 'function'
                        ? column.accessor(row)
                        : toReactNode(rowRecord[column.accessor])
                      : toReactNode(rowRecord[column.id])}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
