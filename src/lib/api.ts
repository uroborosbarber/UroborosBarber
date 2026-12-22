
import { supabase } from './supabase';
import type { Service, Slot } from '../types';

export async function getServices(): Promise<Service[]> {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('active', true)
    .order('sort_order');

  if (error) throw error;
  return (data || []) as Service[];
}

export async function getSlots(
  serviceId: string,
  date: string
): Promise<Slot[]> {
  const { data, error } = await supabase.rpc(
    'get_available_slots',
    {
      p_service_id: serviceId,
      p_date: date
    }
  );

  if (error) throw error;
  return (data || []) as Slot[];
}

export async function createBooking(input: {
  serviceId: string;
  startsAt: string;
  name: string;
  phone: string;
}) {
  const { data, error } = await supabase.rpc(
    'create_booking',
    {
      p_service_id: input.serviceId,
      p_starts_at: input.startsAt,
      p_customer_name: input.name,
      p_customer_phone: input.phone
    }
  );

  if (error) throw error;

  return data as {
    id: string;
    booking_number: string;
    service_name: string;
    price: number;
    starts_at: string;
    status: string;
  };
}

// Consultar reserva del cliente
export async function lookupBooking(
  bookingNumber: string,
  phone: string
) {
  const { data, error } = await supabase.rpc(
    'lookup_booking',
    {
      p_booking_number: bookingNumber,
      p_customer_phone: phone
    }
  );

  if (error) throw error;
  return data;
}

// Cancelar reserva del cliente
export async function cancelBooking(
  bookingNumber: string,
  phone: string
) {
  const { data, error } = await supabase.rpc(
    'cancel_booking',
    {
      p_booking_number: bookingNumber,
      p_customer_phone: phone
    }
  );

  if (error) throw error;
  return data;
}
