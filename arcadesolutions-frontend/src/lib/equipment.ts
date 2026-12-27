/** Frontend-only equipment model for the PLC and sensor flow. Option lists and field rules are unconfirmed; see docs/API.md. */

export interface Sensor { id: string; name: string; type: string; address: string }
export interface Plc { id: string; site: string; name: string; type: string; sensors: Sensor[] }

/** Placeholder list until the backend defines supported PLC types. */
export const PLC_TYPES = ['Siemens S7', 'Allen-Bradley', 'Mitsubishi', 'Schneider', 'Delta', 'Modbus TCP (generic)', 'Other'];

/** The sensor type fixes the unit of measurement. */
export const SENSOR_TYPES = [
  { value: 'temperature', label: 'Temperature', unit: '°C', icon: 'thermometer' },
  { value: 'pressure', label: 'Pressure', unit: 'bar', icon: 'gauge' },
  { value: 'flow', label: 'Flow rate', unit: 'L/min', icon: 'waves' },
  { value: 'level', label: 'Level', unit: '%', icon: 'align-vertical-justify-end' },
  { value: 'humidity', label: 'Humidity', unit: '%', icon: 'droplets' },
  { value: 'gas', label: 'Gas quality', unit: '%', icon: 'wind' },
  { value: 'vibration', label: 'Vibration', unit: 'mm/s', icon: 'activity' },
  { value: 'voltage', label: 'Voltage', unit: 'V', icon: 'zap' },
  { value: 'current', label: 'Current', unit: 'A', icon: 'plug-zap' },
  { value: 'power', label: 'Power', unit: 'kW', icon: 'power' },
] as const;

export const sensorType = (value: string) => SENSOR_TYPES.find((t) => t.value === value);

export const newId = () => Math.random().toString(36).slice(2, 10);

/** Register or memory address as written on the PLC, e.g. 40001, D100 or MW10. */
const ADDRESS_PATTERN = /^[A-Za-z]{0,3}\d{1,6}$/;

export const equipmentValidators = {
  plcName: (v: string) => (v.trim().length < 2 ? 'Enter a PLC name.' : ''),
  plcType: (v: string) => (v ? '' : 'Choose a PLC type.'),
  site: (v: string) => (v ? '' : 'Choose a site.'),
  sensorName: (v: string) => (v.trim().length < 2 ? 'Enter a sensor name.' : ''),
  sensorType: (v: string) => (v ? '' : 'Choose a sensor type.'),
  address: (v: string) => (ADDRESS_PATTERN.test(v.trim()) ? '' : 'Enter an address like 40001 or D100.'),
};
