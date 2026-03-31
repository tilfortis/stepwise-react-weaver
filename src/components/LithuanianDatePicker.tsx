import React, { useState, useCallback, useMemo } from 'react';
import { LITHUANIAN_MONTHS } from '@/utils/helpers';

interface LithuanianDatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
}

const LithuanianDatePicker: React.FC<LithuanianDatePickerProps> = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => {
    if (value) return new Date(value + 'T00:00:00');
    return new Date();
  });

  const selectedDate = useMemo(() => {
    if (!value) return null;
    return new Date(value + 'T00:00:00');
  }, [value]);

  const handleSetDate = useCallback(
    (date: Date) => {
      const y = date.getFullYear();
      const m = String(date.getMonth() + 1).padStart(2, '0');
      const d = String(date.getDate()).padStart(2, '0');
      onChange(`${y}-${m}-${d}`);
      setIsOpen(false);
    },
    [onChange]
  );

  const handleClear = () => {
    onChange('');
  };

  const handlePrevMonth = () => {
    setViewDate((prev) => {
      const d = new Date(prev);
      d.setMonth(d.getMonth() - 1);
      return d;
    });
  };

  const handleNextMonth = () => {
    setViewDate((prev) => {
      const d = new Date(prev);
      d.setMonth(d.getMonth() + 1);
      return d;
    });
  };

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startingDayOfWeek = firstDay.getDay();
  const lithuanianStartingDay = startingDayOfWeek === 0 ? 6 : startingDayOfWeek - 1;

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const days = [];
  for (let i = 0; i < lithuanianStartingDay; i++) {
    days.push(<div key={`empty-${i}`} className="p-2" />);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = dateStr === todayStr;
    const isSelected = value === dateStr;

    let cls = 'p-2 text-sm hover:bg-blue-100 rounded cursor-pointer';
    if (isSelected) {
      cls = 'p-2 text-sm bg-blue-600 text-white font-semibold rounded cursor-pointer';
    } else if (isToday) {
      cls += ' bg-blue-500 text-white font-semibold';
    }

    days.push(
      <button key={day} type="button" className={cls} onClick={() => handleSetDate(new Date(year, month, day))}>
        {day}
      </button>
    );
  }

  return (
    <div>
      <div className="mt-1 relative max-w-xs">
        <input
          type="text"
          className="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
          placeholder="YYYY-MM-DD"
          value={value}
          readOnly
          onClick={() => setIsOpen(true)}
        />
        <button
          type="button"
          onClick={handleClear}
          className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 text-sm"
        >
          Išvalyti
        </button>
      </div>
      {isOpen && (
        <div className="mt-2 bg-white border border-gray-300 rounded-md shadow-lg p-4 max-w-xs">
          <div className="flex justify-between items-center mb-3">
            <button type="button" onClick={handlePrevMonth} className="p-1 hover:bg-gray-100 rounded">
              ‹
            </button>
            <div className="font-semibold">
              {LITHUANIAN_MONTHS[month]} {year}
            </div>
            <button type="button" onClick={handleNextMonth} className="p-1 hover:bg-gray-100 rounded">
              ›
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {['P', 'A', 'T', 'K', 'P', 'Š', 'S'].map((d, i) => (
              <div key={i} className="font-semibold text-gray-600">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 mt-2">{days}</div>
          <div className="flex justify-between mt-3">
            <button
              type="button"
              onClick={() => handleSetDate(new Date())}
              className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
            >
              Šiandien
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
            >
              Uždaryti
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default LithuanianDatePicker;
