import { useQuery } from "@tanstack/react-query";

import { authRepository } from "./api";

export function useSession() {
  return useQuery({
    queryKey: ["me"],
    queryFn: authRepository.me,
    retry: false,
    staleTime: 30_000,
  });
}
