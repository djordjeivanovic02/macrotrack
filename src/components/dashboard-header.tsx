'use client';

import React from 'react';
import { format, addDays, subDays } from 'date-fns';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

type DashboardHeaderProps = {
  currentDate: Date;
  onDateChange: (date: Date) => void;
  onCopyYesterday: () => void;
  isPending: boolean;
};

const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  currentDate,
  onDateChange,
  onCopyYesterday,
  isPending,
}) => {
  return (
    <TooltipProvider>
      <header className="sticky top-0 z-10 flex items-center justify-between bg-card/80 backdrop-blur-sm border-b p-2 md:p-4">
        <div className="flex items-center gap-2 md:gap-4">
          <div className="flex items-center gap-2">
              <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 256 256"
                  className="h-6 w-6 text-primary"
                  >
                  <rect width="256" height="256" fill="none" />
                  <path
                      d="M128,24a104,104,0,1,0,104,104A104.2,104.2,0,0,0,128,24Zm0,192a88,88,0,1,1,88-88A88.1,88.1,0,0,1,128,216Zm48-88a48,48,0,0,1-48,48Z"
                      fill="currentColor"
                  />
              </svg>
              <h1 className="text-lg md:text-xl font-bold tracking-tight">MacroTrack</h1>
          </div>
        </div>
        <div className="flex items-center gap-1 md:gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => onDateChange(subDays(currentDate, 1))}
            disabled={isPending}
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'w-[130px] md:w-[200px] justify-center md:justify-start text-left font-normal',
                  !currentDate && 'text-muted-foreground'
                )}
                disabled={isPending}
              >
                <CalendarIcon className="mr-0 md:mr-2 h-4 w-4" />
                <span className="hidden md:inline">{format(currentDate, 'PPP')}</span>
                <span className="md:hidden">{format(currentDate, 'MMM d')}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={currentDate}
                onSelect={(date) => date && onDateChange(date)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <Button
            variant="outline"
            size="icon"
            onClick={() => onDateChange(addDays(currentDate, 1))}
            disabled={isPending}
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" onClick={onCopyYesterday} disabled={isPending} className="hidden sm:inline-flex">
                <Copy className="mr-2 h-4 w-4" />
                Copy Yesterday
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <p>Copy Yesterday's Meals</p>
            </TooltipContent>
          </Tooltip>
           <Tooltip>
            <TooltipTrigger asChild>
                <Button variant="outline" size="icon" onClick={onCopyYesterday} disabled={isPending} className="sm:hidden">
                    <Copy className="h-4 w-4" />
                    <span className="sr-only">Copy Yesterday's Meals</span>
                </Button>
            </TooltipTrigger>
             <TooltipContent>
              <p>Copy Yesterday's Meals</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </header>
    </TooltipProvider>
  );
};

export default DashboardHeader;
