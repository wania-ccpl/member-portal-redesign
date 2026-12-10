/*
  TanStack Query hooks over the member API: the only way screens read or change data. One place for query
  keys, cache times and invalidation.
*/
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { dropStrayPins } from "@/components/hospitals/hospitals";
import { api } from "@/api";
import type {
  AppNotification,
  AppointmentInput,
  BmiInput,
  Claim,
  ID,
  NewClaimInput,
  Policy,
  RecordsShareInput,
  SignUpInput,
} from "@/api/types";
import { useSession } from "@/store/session";

export const qk = {
  me: ["me"] as const,
  utilization: (policyId: ID) => ["utilization", policyId] as const,
  salient: (policyId: ID) => ["salient", policyId] as const,
  claims: (policyId: ID) => ["claims", policyId] as const,
  claim: (claimNo: string) => ["claim", claimNo] as const,
  claimOptions: (policyId: ID, personId: ID) =>
    ["claim-options", policyId, personId] as const,
  hospitals: ["hospitals"] as const,
  doctors: (hospitalId: ID, specialty: string) =>
    ["doctors", hospitalId, specialty] as const,
  appointments: ["appointments"] as const,
  notifications: ["notifications"] as const,
  healthRecords: (personId: ID) => ["health-records", personId] as const,
  shared: (token: string) => ["shared", token] as const,
};

const MIN = 60_000;

// ------------------------------------------------------------------------------------------------- reads

/** The signed-in member; nothing is asked for a visitor (no session), who gets no data. */
export function useMe() {
  const signedIn = useSession((s) => !!s.token);
  return useQuery({ queryKey: qk.me, queryFn: api.me, staleTime: 5 * MIN, enabled: signedIn });
}

const NO_POLICIES: Policy[] = [];

/**
 * The policy picked in a policy switcher (kept in the session store). Falls back to the first active policy,
 * and repairs a remembered choice that is no longer on the account.
 */
export function useCurrentPolicy() {
  const me = useMe();
  const policyId = useSession((s) => s.policyId);
  const setPolicyId = useSession((s) => s.setPolicyId);
  const policies = me.data?.policies ?? NO_POLICIES;
  const policy =
    policies.find((p) => p.id === policyId) ??
    policies.find((p) => p.status === "active") ??
    policies[0];
  useEffect(() => {
    if (policy && policy.id !== policyId) setPolicyId(policy.id);
  }, [policy, policyId, setPolicyId]);
  return {
    policy,
    policies,
    setPolicyId,
    me: me.data,
    isPending: me.isPending,
    error: me.error,
    refetch: me.refetch,
  };
}

// Limits used change only when a claim is paid or approved: short cache.
export const useUtilization = (policyId: ID | undefined) =>
  useQuery({
    queryKey: qk.utilization(policyId ?? ""),
    queryFn: () => api.utilization(policyId!),
    enabled: !!policyId,
    staleTime: 30_000,
  });

export const useSalient = (policyId: ID | undefined) =>
  useQuery({
    queryKey: qk.salient(policyId ?? ""),
    queryFn: () => api.salientFeatures(policyId!),
    enabled: !!policyId,
    staleTime: 30 * MIN,
  });

/**
 * An <img> src for an insurer logo: a plain URL as it is; a logo served by the API (/api/member/logos/...) needs
 * the session token, so it is fetched once and shown as an object URL. null while loading or when there is none.
 */
export function useLogoSrc(url: string | null | undefined): string | null {
  const viaApi = !!url && url.startsWith("/api/member/");
  const file = useQuery({
    queryKey: ["logo", url],
    queryFn: () => api.logoFile(url!),
    enabled: viaApi,
    staleTime: Infinity,
    retry: false,
  });
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file.data) return;
    const u = URL.createObjectURL(file.data);
    setObjectUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file.data]);
  return viaApi ? objectUrl : (url ?? null);
}

/**
 * BMI result and tips from the API. Sent only once the values settle (the caller debounces), and the last result stays
 * on screen while the next one loads. Kept in memory only; cleared with everything else at sign-out.
 */
export const useBmi = (input: BmiInput | null) =>
  useQuery({
    queryKey: ["bmi", input],
    queryFn: () => api.bmi(input!),
    enabled: !!input,
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  });

export const useClaims = (policyId: ID | undefined) =>
  useQuery({
    queryKey: qk.claims(policyId ?? ""),
    queryFn: () => api.claims(policyId!),
    enabled: !!policyId,
    staleTime: 30_000,
  });

/**
 * Claims of every policy on the account: one cached query per policy (the same cache useClaims reads), flattened.
 * For views that look across policies, e.g. Home's "Needs your attention".
 */
export function useAllClaims(policies: Policy[]) {
  return useQueries({
    queries: policies.map((p) => ({
      queryKey: qk.claims(p.id),
      queryFn: () => api.claims(p.id),
      staleTime: 30_000,
    })),
    combine: (results) => ({
      data: results.flatMap((r) => r.data ?? []),
      isPending: results.some((r) => r.isPending),
    }),
  });
}

export function useClaim(claimNo: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: qk.claim(claimNo),
    queryFn: () => api.claim(claimNo),
    staleTime: 30_000,
    // Opened from a list: show the row already loaded while the full claim refreshes.
    placeholderData: () =>
      qc
        .getQueriesData<Claim[]>({ queryKey: ["claims"] })
        .flatMap(([, list]) => list ?? [])
        .find((c) => c.claimNo === claimNo),
  });
}

export const useClaimOptions = (
  policyId: ID | undefined,
  personId: ID | undefined,
) =>
  useQuery({
    queryKey: qk.claimOptions(policyId ?? "", personId ?? ""),
    queryFn: () => api.claimOptions(policyId!, personId!),
    enabled: !!policyId && !!personId,
    staleTime: 30 * MIN,
  });

export const useHospitals = () =>
  useQuery({
    queryKey: qk.hospitals,
    queryFn: () => api.hospitals().then(dropStrayPins),
    staleTime: 60 * MIN,
  });

export const useDoctors = (
  hospitalId: ID | undefined,
  specialty: string | undefined,
) =>
  useQuery({
    queryKey: qk.doctors(hospitalId ?? "", specialty ?? ""),
    queryFn: () => api.doctors(hospitalId!, specialty!),
    enabled: !!hospitalId && !!specialty,
    staleTime: 60 * MIN,
  });

export const useAppointments = () =>
  useQuery({ queryKey: qk.appointments, queryFn: api.appointments });

export const useNotifications = () =>
  useQuery({
    queryKey: qk.notifications,
    queryFn: api.notifications,
    refetchInterval: MIN,
  });

// ---------------------------------------------------------------------------------------------- account

/** Sign in with CNIC + password; on success the session holds the token (the screen then navigates). */
export function useSignIn() {
  const signIn = useSession((s) => s.signIn);
  return useMutation({
    mutationFn: ({ cnic, password }: { cnic: string; password: string }) =>
      api.signIn(cnic, password),
    onSuccess: ({ token }) => signIn(token),
  });
}

export type SetPasswordInput = { cnic: string; name: string; password: string };

/** First-time setup: CNIC + name as enrolled + new password; signs the member in. */
export function useActivate() {
  const signIn = useSession((s) => s.signIn);
  return useMutation({
    mutationFn: ({ cnic, name, password }: SetPasswordInput) => api.activate(cnic, name, password),
    onSuccess: ({ token }) => signIn(token),
  });
}

/** Sign up: a free account (no company policy); signs the new member in. */
export function useSignUp() {
  const signIn = useSession((s) => s.signIn);
  return useMutation({
    mutationFn: (input: SignUpInput) => api.signUp(input),
    onSuccess: ({ token }) => signIn(token),
  });
}

/** Forgot password: the same CNIC + name proof + new password; signs the member in. */
export function useResetPassword() {
  const signIn = useSession((s) => s.signIn);
  return useMutation({
    mutationFn: ({ cnic, name, password }: SetPasswordInput) => api.resetPassword(cnic, name, password),
    onSuccess: ({ token }) => signIn(token),
  });
}

/** Ends the session here even if the server call fails (the cache is cleared by lib/query-client). */
export function useSignOut() {
  const signOut = useSession((s) => s.signOut);
  return useMutation({
    mutationFn: () => api.signOut().catch(() => undefined),
    onSettled: () => signOut(),
  });
}

// ------------------------------------------------------------------------------------------------ claims

export function useSubmitClaim() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: NewClaimInput) => api.submitClaim(input),
    onSuccess: (claim) => {
      qc.setQueryData(qk.claim(claim.claimNo), claim);
      void qc.invalidateQueries({ queryKey: qk.claims(claim.policyId) });
      void qc.invalidateQueries({ queryKey: qk.notifications });
    },
  });
}

export function useSendDocuments(claimNo: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (files: File[]) => api.sendDocuments(claimNo, files),
    onSuccess: (claim) => {
      qc.setQueryData(qk.claim(claimNo), claim);
      void qc.invalidateQueries({ queryKey: qk.claims(claim.policyId) });
      void qc.invalidateQueries({ queryKey: qk.notifications });
    },
  });
}

/** Fetches the salient features PDF (made by the server) for download. */
export const useSalientPdf = () =>
  useMutation({ mutationFn: (policyId: ID) => api.salientPdf(policyId) });

/** Fetches one document's file (with the session token) for a viewer or download. */
export const useDocumentFile = () =>
  useMutation({ mutationFn: (documentId: ID) => api.documentFile(documentId) });

// ------------------------------------------------------------------------------------------ appointments

export function useRequestAppointment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: AppointmentInput) => api.requestAppointment(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.appointments });
      void qc.invalidateQueries({ queryKey: qk.notifications });
    },
  });
}

// ----------------------------------------------------------------------------------------- notifications

/** Marks read at once (optimistic), rolls back if the server refuses. */
export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids: ID[] | "all") => api.markNotificationsRead(ids),
    onMutate: async (ids) => {
      await qc.cancelQueries({ queryKey: qk.notifications });
      const before = qc.getQueryData<AppNotification[]>(qk.notifications);
      qc.setQueryData<AppNotification[]>(qk.notifications, (list) =>
        list?.map((n) =>
          ids === "all" || ids.includes(n.id) ? { ...n, read: true } : n,
        ),
      );
      return { before };
    },
    onError: (_err, _ids, ctx) =>
      qc.setQueryData(qk.notifications, ctx?.before),
    onSettled: () => qc.invalidateQueries({ queryKey: qk.notifications }),
  });
}

// ---------------------------------------------------------------------------------------- health records

export const useHealthRecords = (personId: ID | undefined) =>
  useQuery({
    queryKey: qk.healthRecords(personId ?? ""),
    queryFn: () => api.healthRecords(personId!),
    enabled: !!personId,
    staleTime: 5 * MIN,
  });

/** Fetches one record's file (with the session token) for the viewer, a download or sending on WhatsApp. */
export const useRecordFile = () =>
  useMutation({ mutationFn: (recordId: ID) => api.recordFile(recordId) });

export const useCreateRecordsShare = () =>
  useMutation({ mutationFn: (input: RecordsShareInput) => api.createRecordsShare(input) });

export const useRevokeRecordsShare = () =>
  useMutation({ mutationFn: (token: string) => api.revokeRecordsShare(token) });

/** Public shared-records page: a 404 means expired or stopped, so never retry. */
export const useSharedRecords = (token: string) =>
  useQuery({
    queryKey: qk.shared(token),
    queryFn: () => api.sharedRecords(token),
    retry: false,
    refetchOnWindowFocus: false,
  });
