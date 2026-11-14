import { useSearchParams } from "react-router-dom";
import { useRef, useState, useEffect, type ChangeEvent } from "react";
import Modal, {
  type ModalHandle,
  ConfirmModal,
  type ConfirmModalHandle,
} from "../components/Modal";
import Button from "../components/Button";
import { policyFormConfig } from "../utils/formConfig";
import Header from "../components/Header";
import Table from "../components/Table";
import type { Employee } from "../types";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { splitFullName, namesMatch } from "../utils/names";
import {
  fetchPolicies,
  createPolicy,
  updatePolicyAsync,
  deletePolicyAsync,
} from "../store/policiesSlice";
import { fetchEmployees } from "../store/employeesSlice";

export default function PolicySearch() {
  const [searchParams] = useSearchParams();
  const userId = searchParams.get("userId");

  const dispatch = useAppDispatch();
  const { data: policiesData, loading, error } = useAppSelector(
    (state) => state.policies
  );
  const employeesData = useAppSelector((state) => state.employees.data);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const addPolicyModalRef = useRef<ModalHandle>(null);
  const editPolicyModalRef = useRef<ModalHandle>(null);
  const deletingPolicyModalRef = useRef<ConfirmModalHandle>(null);

  useEffect(() => {
    dispatch(fetchPolicies());
    dispatch(fetchEmployees());
  }, [dispatch]);

  const handleAddingPolicies = (formData: Record<string, string>) => {
    const employee = employeesData.find((e: Employee) =>
      namesMatch(formData["0"], e.name.first_name, e.name.last_name)
    );

    if (!employee) {
      console.error("No employee found matching:", formData["0"]);
      return;
    }

    const { first_name, last_name } = splitFullName(formData["1"]);
    
    const policyData = {
      name: {
        first_name,
        last_name,
      },
      employee_id: employee.id,
      plan: formData["2"],
      status: formData["3"],
      effective_date: formData["4"],
    };
    dispatch(createPolicy(policyData));
  };

  const handleEditingPolicy = (formData: Record<string, string>) => {
    if (editingId === null) return;

    const { first_name, last_name } = splitFullName(formData["1"]);

    const data = {
      name: { first_name, last_name },
      plan: formData["2"],
      status: formData["3"],
      effective_date: formData["4"],
    };
    dispatch(updatePolicyAsync({ id: editingId, data }));
  };

  const handleOpenAddPolicyModal = () => {
    if (userId) {
      const employee = employeesData.find(
        (e) => e.id.key.String === userId
      );
      if (employee) {
        const initialData = {
          "0": employee.name.first_name + " " + employee.name.last_name,
        };
        addPolicyModalRef.current?.open(initialData);
      } else {
        addPolicyModalRef.current?.open();
      }
    } else {
      addPolicyModalRef.current?.open();
    }
  };

  const handleOpenEditPolicyModal = (id: string) => {
    setEditingId(id);
    const policy = policiesData.find((p) => p.id.key.String === id);
    if (!policy) return;

    const owner = employeesData.find(
      (e) => e.id.key.String === policy.employee_id.key.String
    );
    const initialData = {
      "0": owner
        ? `${owner.name.first_name} ${owner.name.last_name}`
        : "",
      "1": `${policy.name.first_name} ${policy.name.last_name}`.trim(),
      "2": policy.plan,
      "3": policy.status,
      "4": policy.effective_date,
    };
    editPolicyModalRef.current?.open(initialData);
  };

  const handleOpenDeletionModal = (id: string) => {
    setDeletingId(id);
    deletingPolicyModalRef.current?.open();
  };

  const handleDeletion = () => {
    if (deletingId !== null) {
      dispatch(deletePolicyAsync(deletingId));
    }
  };

  const onSearchInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
  };

  const onStatusFilterChange = (e: ChangeEvent<HTMLSelectElement>) => {
    setStatusFilter(e.target.value);
  };

  const filteredPoliciesData = policiesData.filter((policy) => {
    const searchMatch =
      searchTerm === "" ||
      `${policy.name.first_name} ${policy.name.last_name}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      policy.plan.toLowerCase().includes(searchTerm.toLowerCase()) ||
      policy.status.toLowerCase().includes(searchTerm.toLowerCase());

    const statusMatch = statusFilter === "" || policy.status === statusFilter;

    const userMatch = !userId || policy.employee_id.key.String === userId;

    return searchMatch && statusMatch && userMatch;
  });

  if (loading && policiesData.length === 0) {
    return <div className="p-8 text-center text-foreground">Loading policies...</div>;
  }

  if (error) {
    return <div className="p-8 text-center text-red-500">Error: {error}</div>;
  }

  return (
    <section className="w-[min(72rem,94vw)] overflow-hidden rounded-2xl border-2 border-border-default bg-surface-700 sm:rounded-4xl sm:border-4">
      <article>
        <Header
          subject="Policy"
          onChange={onSearchInputChange}
          button={
            <Button
              size="medium"
              text="Add"
              onClick={handleOpenAddPolicyModal}
              className="shrink-0"
            />
          }
          dropdownOptions={["Active", "Pending", "Expired"]}
          dropdownValue={statusFilter}
          onDropdownChange={onStatusFilterChange}
          dropdownPlaceholder="Filter by Status"
        >
          Policies
        </Header>
      </article>
      <hr />
      <article>
        <Table
          tableName="Policies"
          tableData={filteredPoliciesData}
          onEditClick={handleOpenEditPolicyModal}
          onDeleteClick={handleOpenDeletionModal}
        />
      </article>
      <Modal
        heading="Add Policies"
        ref={addPolicyModalRef}
        config={policyFormConfig}
        onClick={handleAddingPolicies}
        employees={employeesData}
        disabled={!!userId}
      />
      <Modal
        heading="Edit Policies"
        config={policyFormConfig}
        ref={editPolicyModalRef}
        onClick={handleEditingPolicy}
      />
      <ConfirmModal
        ref={deletingPolicyModalRef}
        onConfirm={handleDeletion}
        heading="Policy"
      />
    </section>
  );
}
