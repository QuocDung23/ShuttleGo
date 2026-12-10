import { useCallback, useEffect, useState } from "react";

import { bookingRepository } from "@/data/repositories/bookingRepository";
import { usePendingBookingCount } from "@/features/home/PendingBookingCountContext";
import { useRealtimeRefresh } from "@/features/realtime/RealtimeProvider";
import { useOwnerVenueAccess } from "@/features/venue/useOwnerVenueAccess";
import type { ApiBooking } from "@/models/booking";
import { timeToMinutes, toDateKey } from "@/shared/format";

type HomeSnapshot = {
  bookedHours: number;
  pendingBookings: ApiBooking[];
};

const homeCache = new Map<number, HomeSnapshot>();

export function useHomeViewModel() {
  const { primaryVenue, loading: accessLoading, error: accessError } = useOwnerVenueAccess();
  const venueId = primaryVenue?.id ?? null;
  const cached = venueId === null ? undefined : homeCache.get(venueId);
  const { setCount: setPendingCount } = usePendingBookingCount();
  const [bookedHours, setBookedHours] = useState(cached?.bookedHours ?? 0);
  const [pendingBookings, setPendingBookings] = useState<ApiBooking[]>(cached?.pendingBookings ?? []);
  const [loading, setLoading] = useState(cached === undefined);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey((value) => value + 1), []);
  useRealtimeRefresh(
    ["booking.payment_reported", "booking.status_changed"],
    reload,
  );

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active || accessLoading) return;
      if (accessError) {
        setError(accessError);
        setLoading(false);
        return;
      }
      if (venueId === null) {
        setError("Không tìm thấy thông tin sân của tài khoản này.");
        setLoading(false);
        return;
      }

      const previous = homeCache.get(venueId);
      if (previous) {
        setBookedHours(previous.bookedHours);
        setPendingBookings(previous.pendingBookings);
      }
      setLoading(previous === undefined);
      setError("");

      void Promise.all([
        bookingRepository.listAll({ venueId, status: "pending" }),
        bookingRepository.listAll({ venueId, date: toDateKey(new Date()) }),
      ])
        .then(([nextPendingBookings, todayBookings]) => {
          if (!active) return;
          setPendingBookings(nextPendingBookings);
          setPendingCount(nextPendingBookings.length);

          const bookedMinutes = todayBookings
            .filter((booking) => booking.status !== "cancelled")
            .reduce(
              (sum, booking) =>
                sum + Math.max(0, timeToMinutes(booking.endTime) - timeToMinutes(booking.startTime)),
              0,
            );
          const nextBookedHours = Math.round((bookedMinutes / 60) * 10) / 10;
          setBookedHours(nextBookedHours);
          homeCache.set(venueId, {
            bookedHours: nextBookedHours,
            pendingBookings: nextPendingBookings,
          });
        })
        .catch((e) => {
          if (active && previous === undefined) {
            setError(e instanceof Error ? e.message : "Không tải được dữ liệu tổng quan.");
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });

    return () => {
      active = false;
    };
  }, [accessError, accessLoading, reloadKey, setPendingCount, venueId]);

  const removeResolvedBooking = (id: number) => {
    const snapshot = venueId === null ? undefined : homeCache.get(venueId);
    if (snapshot && venueId !== null) {
      const next = snapshot.pendingBookings.filter((booking) => booking.id !== id);
      homeCache.set(venueId, { ...snapshot, pendingBookings: next });
      setPendingCount(next.length);
    }
    setPendingBookings((current) => current.filter((booking) => booking.id !== id));
    reload();
  };

  const resolveBooking = async (booking: ApiBooking, status: "confirmed" | "cancelled") => {
    const markPaid = status === "confirmed" && booking.paymentStatus === "pending_verification";
    await bookingRepository.updateStatus(booking.id, status, markPaid);
    removeResolvedBooking(booking.id);
  };

  return {
    venueName: primaryVenue?.name ?? "",
    bookedHours, pendingBookings, reload, loading, error, resolveBooking,
  };
}
