import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import type { Policy, CreatePolicyData, UpdatePolicyData } from "../types";
import { policyApi } from "../services/api";
import { getApiErrorMessage } from "../utils/errors";

interface PoliciesState {
  data: Policy[];
  loading: boolean;
  error: string | null;
  // True once a fetch has succeeded; page mounts dispatch fetchPolicies on
  // every visit, so skip the network round trip when data is already here.
  // Mutations keep `data` up to date locally, so it stays coherent.
  fetched: boolean;
}

const initialState: PoliciesState = {
  data: [],
  loading: false,
  error: null,
  fetched: false,
};

export const fetchPolicies = createAsyncThunk(
  "policies/fetchAll",
  async (_arg: { force?: boolean } | undefined, { rejectWithValue }) => {
    try {
      const response = await policyApi.getAll();
      return response.data;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to fetch policies"));
    }
  },
  {
    condition: (arg, { getState }) =>
      arg?.force === true ||
      !(getState() as { policies: PoliciesState }).policies.fetched,
  }
);

export const createPolicy = createAsyncThunk(
  "policies/create",
  async (policyData: CreatePolicyData, { rejectWithValue, dispatch }) => {
    try {
      await policyApi.create(policyData);
      dispatch(fetchPolicies({ force: true }));
      return null;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to create policy"));
    }
  }
);

export const updatePolicyAsync = createAsyncThunk(
  "policies/update",
  async (
    { id, data }: { id: string; data: UpdatePolicyData },
    { rejectWithValue, dispatch }
  ) => {
    try {
      await policyApi.update(id, data);
      dispatch(fetchPolicies({ force: true }));
      return { id, data };
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to update policy"));
    }
  }
);

export const deletePolicyAsync = createAsyncThunk(
  "policies/delete",
  async (id: string, { rejectWithValue }) => {
    try {
      await policyApi.delete(id);
      return id;
    } catch (error: unknown) {
      return rejectWithValue(getApiErrorMessage(error, "Failed to delete policy"));
    }
  }
);

const policiesSlice = createSlice({
  name: "policies",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPolicies.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPolicies.fulfilled, (state, action) => {
        state.loading = false;
        state.fetched = true;
        state.data = action.payload;
      })
      .addCase(fetchPolicies.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(createPolicy.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createPolicy.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createPolicy.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(updatePolicyAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updatePolicyAsync.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updatePolicyAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(deletePolicyAsync.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deletePolicyAsync.fulfilled, (state, action) => {
        state.loading = false;
        state.data = state.data.filter(
          (p) => p.id.key.String !== action.payload
        );
      })
      .addCase(deletePolicyAsync.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearError } = policiesSlice.actions;
export default policiesSlice.reducer;
