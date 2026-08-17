"use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import {
  onSnapshot,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc
} from "firebase/firestore";
import { db, auth } from "@/lib/firebase";
import { signOut } from "firebase/auth";
import { 
  Filter, 
  Search, 
  Plus, 
  Camera, 
  Image as ImageIcon, 
  X, 
  LogOut, 
  FileSpreadsheet, 
  Loader2, 
  Store, 
  Layers, 
  Edit2, 
  Trash2, 
  AlertTriangle, 
  Check 
} from "lucide-react";

const STRING_OPERATORS = [
  { value: "contains", label: "Contains" },
  { value: "equals", label: "Equals" },
  { value: "startsWith", label: "Starts with" },
  { value: "endsWith", label: "Ends with" },
  { value: "isEmpty", label: "Is empty" },
  { value: "isNotEmpty", label: "Is not empty" }
];

const NUMBER_OPERATORS = [
  { value: "equals", label: "Equals" },
  { value: "notEquals", label: "Not equals" },
  { value: "greaterThan", label: "> Greater than" },
  { value: "greaterThanOrEqual", label: ">= Greater or eq" },
  { value: "lessThan", label: "< Less than" },
  { value: "lessThanOrEqual", label: "<= Less or eq" },
  { value: "isEmpty", label: "Is empty" },
  { value: "isNotEmpty", label: "Is not empty" }
];

const formatUSD = (amount) => {
  const num = parseFloat(amount);
  if (isNaN(num) || num === 0) return "$0.00";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
};

const formatIQD = (amount) => {
  const num = parseFloat(amount);
  if (isNaN(num) || num === 0) return "0 IQD";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(num) + " IQD";
};

const ExcelFilterDropdown = ({
  columnKey,
  type = "string",
  storeItems,
  columnFilters,
  activeFilterDropdown,
  setActiveFilterDropdown,
  handleUpdateColumnFilter,
  clearColumnFilter
}) => {
  const [search, setSearch] = useState("");
  const buttonRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });
  const isOpen = activeFilterDropdown === columnKey;
  const operators = type === "number" ? NUMBER_OPERATORS : STRING_OPERATORS;

  const filterState = columnFilters[columnKey] || {
    operator: operators[0].value,
    textValue: "",
    selectedValues: []
  };
  const { operator, textValue, selectedValues } = filterState;

  const uniqueValues = useMemo(() => {
    const vals = new Set();
    storeItems.forEach((item) => {
      let val = "";
      if (columnKey === "name") val = item.name;
      if (columnKey === "companyName") val = item.companyName || "N/A";
      if (columnKey === "boughtPriceUSD") val = item.boughtPriceUSD;
      if (columnKey === "boughtPriceIQD") val = item.boughtPriceIQD;
      if (columnKey === "outPriceUSD") val = item.outPriceUSD;
      if (columnKey === "outPriceIQD") val = item.outPriceIQD;
      if (columnKey === "quantity") val = item.quantity;

      vals.add(String(val ?? ""));
    });
    return Array.from(vals).sort();
  }, [storeItems, columnKey]);

  const displayValues = uniqueValues.filter((v) =>
    v.toLowerCase().includes(search.toLowerCase())
  );
  const isActive = !!(
    textValue ||
    (selectedValues && selectedValues.length > 0) ||
    ["isEmpty", "isNotEmpty"].includes(operator)
  );

  const toggleDropdown = (e) => {
    e.stopPropagation();
    if (!isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const leftPos = Math.min(rect.left, window.innerWidth - 270);
      setCoords({
        top: rect.bottom + 6,
        left: Math.max(8, leftPos)
      });
      setActiveFilterDropdown(columnKey);
    } else {
      setActiveFilterDropdown(null);
    }
  };

  const handleCheckbox = (val, checked) => {
    const current = selectedValues || [];
    const updated = checked ? [...current, val] : current.filter((v) => v !== val);
    handleUpdateColumnFilter(columnKey, { selectedValues: updated });
  };

  const handleSelectAll = (checked) => {
    handleUpdateColumnFilter(columnKey, {
      selectedValues: checked ? [...uniqueValues] : []
    });
  };

  return (
    <div className="filter-dropdown-container" style={{ display: "inline-block" }}>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleDropdown}
        style={{
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "4px",
          borderRadius: "6px",
          border: "none",
          background: isActive ? "#2563eb" : "rgba(255, 255, 255, 0.18)",
          color: isActive ? "#ffffff" : "#cbd5e1"
        }}
      >
        <Filter size={12} />
      </button>

      {isOpen && (
        <div
          style={{
            position: "fixed",
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            background: "#ffffff",
            border: "1.5px solid #0f172a",
            borderRadius: "10px",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
            zIndex: 2147483647,
            width: "255px",
            maxWidth: "92vw",
            display: "flex",
            flexDirection: "column",
            cursor: "default",
            overflow: "hidden",
            color: "#1e293b",
            fontSize: "13px"
          }}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div
            style={{
              padding: "10px",
              borderBottom: "1px solid #f1f5f9",
              backgroundColor: "#f8fafc",
              display: "flex",
              flexDirection: "column",
              gap: "6px"
            }}
          >
            <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
              Condition
            </span>
            <select
              value={operator || operators[0].value}
              onChange={(e) =>
                handleUpdateColumnFilter(columnKey, { operator: e.target.value })
              }
              style={{
                width: "100%",
                padding: "6px 8px",
                borderRadius: "6px",
                border: "1px solid #cbd5e1",
                fontSize: "13px",
                color: "#0f172a",
                fontWeight: "600",
                background: "#ffffff",
                outline: "none"
              }}
            >
              {operators.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
            </select>
            {!["isEmpty", "isNotEmpty"].includes(operator) && (
              <input
                type={type === "number" ? "number" : "text"}
                placeholder="Value..."
                value={textValue || ""}
                onChange={(e) =>
                  handleUpdateColumnFilter(columnKey, { textValue: e.target.value })
                }
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "6px 8px",
                  borderRadius: "6px",
                  border: "1px solid #cbd5e1",
                  fontSize: "13px",
                  color: "#0f172a",
                  fontWeight: "600",
                  outline: "none"
                }}
              />
            )}
          </div>

          <div style={{ padding: "10px", display: "flex", flexDirection: "column", flex: 1 }}>
            <span style={{ margin: "0 0 6px 0", fontSize: "11px", fontWeight: "700", color: "#475569", textTransform: "uppercase" }}>
              Values
            </span>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                border: "1px solid #e2e8f0",
                borderRadius: "6px",
                padding: "5px 8px",
                marginBottom: "6px",
                backgroundColor: "#f8fafc"
              }}
            >
              <Search size={13} color="#94a3b8" />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  width: "100%",
                  fontSize: "13px",
                  color: "#0f172a",
                  fontWeight: "600",
                  marginLeft: "6px",
                  backgroundColor: "transparent"
                }}
              />
            </div>

            <div
              style={{
                maxHeight: "140px",
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: "2px"
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                  padding: "4px",
                  cursor: "pointer",
                  fontWeight: "700",
                  color: "#0f172a"
                }}
              >
                <input
                  type="checkbox"
                  checked={
                    selectedValues.length === uniqueValues.length &&
                    uniqueValues.length > 0
                  }
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  style={{ cursor: "pointer", width: "14px", height: "14px", accentColor: "#2563eb" }}
                />
                <span>(Select All)</span>
              </label>
              {displayValues.map((val) => (
                <label
                  key={val}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "13px",
                    padding: "4px",
                    cursor: "pointer",
                    fontWeight: "600",
                    color: "#334155"
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "#f1f5f9"}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
                >
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(val)}
                    onChange={(e) => handleCheckbox(val, e.target.checked)}
                    style={{ cursor: "pointer", width: "14px", height: "14px", accentColor: "#2563eb" }}
                  />
                  <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {val === "" ? "(Blank)" : val}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderTop: "1px solid #f1f5f9",
              padding: "8px 10px",
              backgroundColor: "#f8fafc"
            }}
          >
            <button
              type="button"
              onClick={() => clearColumnFilter(columnKey)}
              style={{
                background: "transparent",
                border: "none",
                color: "#ef4444",
                fontSize: "12px",
                cursor: "pointer",
                fontWeight: "700"
              }}
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setActiveFilterDropdown(null)}
              style={{
                background: "#2563eb",
                border: "none",
                color: "#ffffff",
                fontSize: "12px",
                padding: "4px 10px",
                borderRadius: "5px",
                cursor: "pointer",
                fontWeight: "700"
              }}
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const TableHeader = ({
  title,
  columnKey,
  type = "string",
  colWidth,
  handleSort,
  getSortIcon,
  storeItems,
  columnFilters,
  activeFilterDropdown,
  setActiveFilterDropdown,
  handleUpdateColumnFilter,
  clearColumnFilter,
  badge
}) => (
  <th
    style={{
      backgroundColor: "#1e293b",
      color: "#f8fafc",
      padding: "12px 8px",
      textAlign: "left",
      fontSize: "13px",
      fontWeight: "700",
      whiteSpace: "nowrap",
      borderRight: "1px solid #334155",
      width: colWidth || "auto",
      userSelect: "none"
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "4px"
      }}
    >
      <div
        onClick={() => handleSort(columnKey)}
        style={{
          cursor: "pointer",
          display: "flex",
          alignItems: "center",
          gap: "4px",
          flex: 1,
          overflow: "hidden"
        }}
      >
        <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{title}</span>
        {badge && (
          <span style={{ fontSize: "9px", padding: "1px 4px", borderRadius: "3px", backgroundColor: badge.bg, color: badge.color, fontWeight: "800" }}>
            {badge.label}
          </span>
        )}
        <span style={{ fontSize: "11px", color: "#60a5fa" }}>
          {getSortIcon(columnKey)}
        </span>
      </div>
      <ExcelFilterDropdown
        columnKey={columnKey}
        type={type}
        storeItems={storeItems}
        columnFilters={columnFilters}
        activeFilterDropdown={activeFilterDropdown}
        setActiveFilterDropdown={setActiveFilterDropdown}
        handleUpdateColumnFilter={handleUpdateColumnFilter}
        clearColumnFilter={clearColumnFilter}
      />
    </div>
  </th>
);

export default function StorePage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [storeItems, setStoreItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [companySearch, setCompanySearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  const [sortConfig, setSortConfig] = useState({ key: "name", direction: "asc" });
  const [columnFilters, setColumnFilters] = useState({});
  const [activeFilterDropdown, setActiveFilterDropdown] = useState(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [base64Image, setBase64Image] = useState(null);
  const [isCompressingImg, setIsCompressingImg] = useState(false);
  const [viewImageModal, setViewImageModal] = useState(null);

  const [itemForm, setItemForm] = useState({
    name: "",
    quantity: "",
    boughtPriceUSD: "",
    boughtPriceIQD: "",
    outPriceUSD: "",
    outPriceIQD: "",
    companyName: ""
  });

  const [nameSuggestions, setNameSuggestions] = useState([]);
  const [showNameSuggestions, setShowNameSuggestions] = useState(false);
  const [companySuggestions, setCompanySuggestions] = useState([]);
  const [showCompanySuggestions, setShowCompanySuggestions] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".filter-dropdown-container")) {
        setActiveFilterDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (authLoading || !user) return;
    
    setIsLoading(true);
    const colRef = collection(db, "electricStoreItems");

    const unsubscribe = onSnapshot(
      colRef,
      (snapshot) => {
        const items = [];
        snapshot.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...docSnap.data() });
        });
        setStoreItems(items);
        setIsLoading(false);
      },
      (err) => {
        console.error("Firestore read error:", err);
        setIsLoading(false);
      }
    );

    return () => unsubscribe();
  }, [authLoading, user]);

  const handleNameChange = (e) => {
    const queryStr = e.target.value;
    setItemForm((prev) => ({ ...prev, name: queryStr }));

    if (queryStr.trim().length === 0) {
      setNameSuggestions([]);
      setShowNameSuggestions(false);
      return;
    }

    const lowerQuery = queryStr.toLowerCase().trim();
    const normalizeText = (text) =>
      (text || "")
        .toLowerCase()
        .replace(/ي/g, "ی")
        .replace(/ك/g, "ک")
        .replace(/ە/g, "ە");

    const normalizedQuery = normalizeText(lowerQuery);

    const matches = storeItems
      .filter((item) => normalizeText(item.name).includes(normalizedQuery))
      .map((item) => ({
        name: item.name,
        companyName: item.companyName || "",
        boughtPriceUSD: item.boughtPriceUSD || "",
        boughtPriceIQD: item.boughtPriceIQD || "",
        outPriceUSD: item.outPriceUSD || "",
        outPriceIQD: item.outPriceIQD || ""
      }));

    const uniqueMatches = Array.from(new Map(matches.map((m) => [m.name, m])).values());
    setNameSuggestions(uniqueMatches.slice(0, 5));
    setShowNameSuggestions(uniqueMatches.length > 0);
  };

  const handleSelectNameSuggestion = (suggestion) => {
    setItemForm((prev) => ({
      ...prev,
      name: suggestion.name,
      companyName: suggestion.companyName || prev.companyName,
      boughtPriceUSD: suggestion.boughtPriceUSD || prev.boughtPriceUSD,
      boughtPriceIQD: suggestion.boughtPriceIQD || prev.boughtPriceIQD,
      outPriceUSD: suggestion.outPriceUSD || prev.outPriceUSD,
      outPriceIQD: suggestion.outPriceIQD || prev.outPriceIQD
    }));
    setShowNameSuggestions(false);
  };

  const handleCompanyChange = (e) => {
    const queryStr = e.target.value;
    setItemForm((prev) => ({ ...prev, companyName: queryStr }));

    if (queryStr.trim().length === 0) {
      setCompanySuggestions([]);
      setShowCompanySuggestions(false);
      return;
    }

    const lowerQuery = queryStr.toLowerCase().trim();
    const suppliers = new Set();

    storeItems.forEach((item) => {
      if (item.companyName && item.companyName.toLowerCase().includes(lowerQuery) && item.companyName !== "N/A") {
        suppliers.add(item.companyName.trim());
      }
    });

    const uniqueList = Array.from(suppliers);
    setCompanySuggestions(uniqueList.slice(0, 5));
    setShowCompanySuggestions(uniqueList.length > 0);
  };

  const handleSelectCompanySuggestion = (company) => {
    setItemForm((prev) => ({ ...prev, companyName: company }));
    setShowCompanySuggestions(false);
  };

  const handleImageCapture = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressingImg(true);
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 700;
        const MAX_HEIGHT = 700;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const compressedBase64 = canvas.toDataURL("image/jpeg", 0.7);
        setBase64Image(compressedBase64);
        setIsCompressingImg(false);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    setItemForm({
      name: item.name || "",
      quantity: item.quantity !== undefined ? item.quantity : "",
      boughtPriceUSD: item.boughtPriceUSD !== undefined ? item.boughtPriceUSD : "",
      boughtPriceIQD: item.boughtPriceIQD !== undefined ? item.boughtPriceIQD : "",
      outPriceUSD: item.outPriceUSD !== undefined ? item.outPriceUSD : "",
      outPriceIQD: item.outPriceIQD !== undefined ? item.outPriceIQD : "",
      companyName: item.companyName || ""
    });
    setBase64Image(item.imageUrl || null);
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    if (!itemForm.name.trim()) return;

    if (editingItem) {
      setConfirmDialog({
        type: "edit",
        data: itemForm,
        title: "Confirm Item Update",
        message: `Are you sure you want to update "${itemForm.name}"?`
      });
    } else {
      executeSaveItem();
    }
  };

  const executeSaveItem = async () => {
    setIsSubmitting(true);
    try {
      const itemData = {
        name: itemForm.name.trim(),
        quantity: parseInt(itemForm.quantity) || 0,
        boughtPriceUSD: parseFloat(itemForm.boughtPriceUSD) || 0,
        boughtPriceIQD: parseFloat(itemForm.boughtPriceIQD) || 0,
        outPriceUSD: parseFloat(itemForm.outPriceUSD) || 0,
        outPriceIQD: parseFloat(itemForm.outPriceIQD) || 0,
        companyName: itemForm.companyName.trim() || "N/A",
        imageUrl: base64Image || null,
        updatedAt: new Date().toISOString()
      };

      if (editingItem) {
        await updateDoc(doc(db, "electricStoreItems", editingItem.id), itemData);
      } else {
        await addDoc(collection(db, "electricStoreItems"), {
          ...itemData,
          createdAt: new Date().toISOString(),
          createdBy: user?.email || "admin"
        });
      }

      setIsAddModalOpen(false);
      setEditingItem(null);
      setConfirmDialog(null);
      setItemForm({
        name: "",
        quantity: "",
        boughtPriceUSD: "",
        boughtPriceIQD: "",
        outPriceUSD: "",
        outPriceIQD: "",
        companyName: ""
      });
      setBase64Image(null);
    } catch (err) {
      console.error("Save error:", err);
      alert("Failed to save: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRequest = (item) => {
    setConfirmDialog({
      type: "delete",
      data: item,
      title: "Confirm Item Deletion",
      message: `Are you sure you want to delete "${item.name}"? This action cannot be undone.`
    });
  };

  const executeDeleteItem = async () => {
    if (!confirmDialog?.data?.id) return;
    setIsSubmitting(true);
    try {
      await deleteDoc(doc(db, "electricStoreItems", confirmDialog.data.id));
      setConfirmDialog(null);
    } catch (err) {
      console.error("Delete error:", err);
      alert("Failed to delete item: " + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const sortItems = useCallback(
    (items) => {
      return [...items].sort((a, b) => {
        const key = sortConfig.key;
        const direction = sortConfig.direction;

        let valA = a[key] ?? "";
        let valB = b[key] ?? "";

        if (typeof valA === "string") {
          return direction === "asc"
            ? valA.localeCompare(valB)
            : valB.localeCompare(valA);
        }
        return direction === "asc" ? valA - valB : valB - valA;
      });
    },
    [sortConfig]
  );

  const handleSort = (key) => {
    const newDirection =
      sortConfig.key === key && sortConfig.direction === "asc" ? "desc" : "asc";
    setSortConfig({ key, direction: newDirection });
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) return "↕";
    return sortConfig.direction === "asc" ? "↑" : "↓";
  };

  const handleUpdateColumnFilter = useCallback((columnKey, updates) => {
    setColumnFilters((prev) => {
      const current = prev[columnKey] || {
        operator: "",
        textValue: "",
        selectedValues: []
      };
      const next = { ...current, ...updates };
      if (
        !next.operator &&
        !next.textValue &&
        (!next.selectedValues || next.selectedValues.length === 0)
      ) {
        const newFilters = { ...prev };
        delete newFilters[columnKey];
        return newFilters;
      }
      return { ...prev, [columnKey]: next };
    });
  }, []);

  const clearColumnFilter = useCallback((columnKey) => {
    setColumnFilters((prev) => {
      const next = { ...prev };
      delete next[columnKey];
      return next;
    });
  }, []);

  const evaluateFilter = (itemValue, filterData, type = "string") => {
    if (!filterData) return true;
    const { operator, textValue, selectedValues } = filterData;

    if (selectedValues && selectedValues.length > 0) {
      if (!selectedValues.includes(String(itemValue))) return false;
    }

    if (operator && (textValue !== "" || ["isEmpty", "isNotEmpty"].includes(operator))) {
      const valStr = String(itemValue || "").toLowerCase();
      const searchStr = String(textValue).toLowerCase();
      const valNum = Number(itemValue);
      const searchNum = Number(textValue);

      switch (operator) {
        case "contains":
          return valStr.includes(searchStr);
        case "equals":
          return type === "number" ? valNum === searchNum : valStr === searchStr;
        case "notEquals":
          return type === "number" ? valNum !== searchNum : valStr !== searchStr;
        case "startsWith":
          return valStr.startsWith(searchStr);
        case "endsWith":
          return valStr.endsWith(searchStr);
        case "greaterThan":
          return valNum > searchNum;
        case "greaterThanOrEqual":
          return valNum >= searchNum;
        case "lessThan":
          return valNum < searchNum;
        case "lessThanOrEqual":
          return valNum <= searchNum;
        case "isEmpty":
          return !itemValue || itemValue === "N/A" || itemValue === "-";
        case "isNotEmpty":
          return !!itemValue && itemValue !== "N/A" && itemValue !== "-";
        default:
          return true;
      }
    }
    return true;
  };

  const filteredItems = useMemo(() => {
    const sorted = sortItems(storeItems);

    return sorted.filter((item) => {
      const matchesName =
        !searchQuery ||
        item.name?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCompany =
        !companySearch ||
        item.companyName?.toLowerCase().includes(companySearch.toLowerCase());

      if (!(matchesName && matchesCompany)) return false;

      for (const [columnKey, filterData] of Object.entries(columnFilters)) {
        let itemValue = item[columnKey] ?? "";

        const isNum = [
          "quantity",
          "boughtPriceUSD",
          "boughtPriceIQD",
          "outPriceUSD",
          "outPriceIQD"
        ].includes(columnKey);

        if (!evaluateFilter(itemValue, filterData, isNum ? "number" : "string"))
          return false;
      }
      return true;
    });
  }, [storeItems, searchQuery, companySearch, sortItems, columnFilters]);

  const totalQuantity = useMemo(
    () => filteredItems.reduce((sum, item) => sum + (parseFloat(item.quantity) || 0), 0),
    [filteredItems]
  );
  const totalBoughtUSD = useMemo(
    () =>
      filteredItems.reduce(
        (sum, item) => sum + ((parseFloat(item.boughtPriceUSD) || 0) * (parseFloat(item.quantity) || 0)),
        0
      ),
    [filteredItems]
  );
  const totalBoughtIQD = useMemo(
    () =>
      filteredItems.reduce(
        (sum, item) => sum + ((parseFloat(item.boughtPriceIQD) || 0) * (parseFloat(item.quantity) || 0)),
        0
      ),
    [filteredItems]
  );

  const exportToExcel = () => {
    setIsExporting(true);
    setTimeout(() => {
      try {
        const exportData = filteredItems.map((item) => ({
          "Item Name": item.name,
          "Quantity": item.quantity,
          "Bought Price ($)": item.boughtPriceUSD ? formatUSD(item.boughtPriceUSD) : "-",
          "Bought Price (IQD)": item.boughtPriceIQD ? formatIQD(item.boughtPriceIQD) : "-",
          "Sell Price ($)": item.outPriceUSD ? formatUSD(item.outPriceUSD) : "-",
          "Sell Price (IQD)": item.outPriceIQD ? formatIQD(item.outPriceIQD) : "-",
          "Supplier": item.companyName || "N/A",
          "Total Bought ($)": item.boughtPriceUSD ? formatUSD(item.boughtPriceUSD * item.quantity) : "-",
          "Total Bought (IQD)": item.boughtPriceIQD ? formatIQD(item.boughtPriceIQD * item.quantity) : "-"
        }));

        const ws = XLSX.utils.json_to_sheet(exportData);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Electric Store");
        XLSX.writeFile(wb, `electric_inventory_${Date.now()}.xlsx`);
      } catch (err) {
        console.error("Excel export error:", err);
      } finally {
        setIsExporting(false);
      }
    }, 150);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/login");
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  if (authLoading) {
    return (
      <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh", backgroundColor: "#f8fafc" }}>
        <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { 100% { transform: rotate(360deg); } }` }} />
        <Loader2 size={32} style={{ animation: "spin 1s linear infinite", color: "#2563eb" }} />
      </div>
    );
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
        backgroundColor: "#f8fafc",
        color: "#1e293b",
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      <header
        style={{
          flexShrink: 0,
          padding: "10px 16px",
          backgroundColor: "#ffffff",
          borderBottom: "1px solid #e2e8f0"
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "8px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ padding: "7px", borderRadius: "8px", backgroundColor: "#eff6ff", color: "#2563eb", display: "flex" }}>
              <Store size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: "18px", color: "#0f172a", margin: 0, fontWeight: "800" }}>
                Electrical Store
              </h1>
              <span style={{ fontSize: "12px", color: "#64748b" }}>{user?.email || "Admin"}</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              onClick={() => {
                setEditingItem(null);
                setItemForm({
                  name: "",
                  quantity: "",
                  boughtPriceUSD: "",
                  boughtPriceIQD: "",
                  outPriceUSD: "",
                  outPriceIQD: "",
                  companyName: ""
                });
                setBase64Image(null);
                setIsAddModalOpen(true);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                backgroundColor: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                cursor: "pointer",
                fontWeight: "700",
                fontSize: "14px"
              }}
            >
              <Plus size={16} /> Add Item
            </button>
            <button
              onClick={exportToExcel}
              disabled={isExporting}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "8px 14px",
                backgroundColor: "#ffffff",
                color: "#059669",
                border: "1px solid #a7f3d0",
                borderRadius: "8px",
                cursor: isExporting ? "wait" : "pointer",
                fontWeight: "700",
                fontSize: "14px"
              }}
            >
              {isExporting ? <Loader2 size={15} style={{ animation: "spin 1s linear infinite" }} /> : <FileSpreadsheet size={15} />}
              <span>Excel</span>
            </button>
            <button
              onClick={handleLogout}
              title="Logout"
              style={{
                display: "flex",
                alignItems: "center",
                padding: "8px 10px",
                backgroundColor: "#ffffff",
                color: "#64748b",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                cursor: "pointer"
              }}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "8px",
            marginTop: "10px"
          }}
        >
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <Search size={16} color="#94a3b8" style={{ position: "absolute", left: "10px" }} />
            <input
              type="text"
              placeholder="Search Name (English / کوردی)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "8px 10px 8px 34px",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                outline: "none",
                fontSize: "14px",
                color: "#0f172a",
                fontWeight: "500",
                backgroundColor: "#f8fafc"
              }}
            />
          </div>
          <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
            <Layers size={16} color="#94a3b8" style={{ position: "absolute", left: "10px" }} />
            <input
              type="text"
              placeholder="Search Supplier / Company..."
              value={companySearch}
              onChange={(e) => setCompanySearch(e.target.value)}
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "8px 10px 8px 34px",
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                outline: "none",
                fontSize: "14px",
                color: "#0f172a",
                fontWeight: "500",
                backgroundColor: "#f8fafc"
              }}
            />
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: "10px",
            fontSize: "13px",
            fontWeight: "700",
            flexWrap: "wrap",
            gap: "8px"
          }}
        >
          <div style={{ color: "#64748b" }}>
            Items: <span style={{ color: "#0f172a" }}>{filteredItems.length}</span>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <span style={{ padding: "4px 8px", borderRadius: "6px", backgroundColor: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0" }}>
              Total USD: {formatUSD(totalBoughtUSD)}
            </span>
            <span style={{ padding: "4px 8px", borderRadius: "6px", backgroundColor: "#ecfdf5", color: "#059669", border: "1px solid #a7f3d0" }}>
              Total IQD: {formatIQD(totalBoughtIQD)}
            </span>
          </div>
        </div>
      </header>

      <main
        style={{
          flex: 1,
          overflowY: "auto",
          overflowX: "auto",
          WebkitOverflowScrolling: "touch",
          padding: 0
        }}
      >
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            backgroundColor: "#ffffff",
            minWidth: "1020px"
          }}
        >
          <thead style={{ position: "sticky", top: 0, zIndex: 20 }}>
            <tr>
              <th
                style={{
                  backgroundColor: "#1e293b",
                  color: "#f8fafc",
                  padding: "12px 6px",
                  textAlign: "center",
                  width: "68px",
                  fontSize: "13px",
                  fontWeight: "700",
                  borderRight: "1px solid #334155"
                }}
              >
                Photo
              </th>

              <TableHeader
                title="Item Name (ناوی ماددە)"
                columnKey="name"
                colWidth="22%"
                handleSort={handleSort}
                getSortIcon={getSortIcon}
                storeItems={storeItems}
                columnFilters={columnFilters}
                activeFilterDropdown={activeFilterDropdown}
                setActiveFilterDropdown={setActiveFilterDropdown}
                handleUpdateColumnFilter={handleUpdateColumnFilter}
                clearColumnFilter={clearColumnFilter}
              />

              <TableHeader
                title="Qty"
                columnKey="quantity"
                type="number"
                colWidth="8%"
                handleSort={handleSort}
                getSortIcon={getSortIcon}
                storeItems={storeItems}
                columnFilters={columnFilters}
                activeFilterDropdown={activeFilterDropdown}
                setActiveFilterDropdown={setActiveFilterDropdown}
                handleUpdateColumnFilter={handleUpdateColumnFilter}
                clearColumnFilter={clearColumnFilter}
              />

              <TableHeader
                title="Bought ($)"
                columnKey="boughtPriceUSD"
                type="number"
                colWidth="11%"
                badge={{ label: "Bought", bg: "#065f46", color: "#a7f3d0" }}
                handleSort={handleSort}
                getSortIcon={getSortIcon}
                storeItems={storeItems}
                columnFilters={columnFilters}
                activeFilterDropdown={activeFilterDropdown}
                setActiveFilterDropdown={setActiveFilterDropdown}
                handleUpdateColumnFilter={handleUpdateColumnFilter}
                clearColumnFilter={clearColumnFilter}
              />

              <TableHeader
                title="Bought (IQD)"
                columnKey="boughtPriceIQD"
                type="number"
                colWidth="12%"
                badge={{ label: "Bought", bg: "#065f46", color: "#a7f3d0" }}
                handleSort={handleSort}
                getSortIcon={getSortIcon}
                storeItems={storeItems}
                columnFilters={columnFilters}
                activeFilterDropdown={activeFilterDropdown}
                setActiveFilterDropdown={setActiveFilterDropdown}
                handleUpdateColumnFilter={handleUpdateColumnFilter}
                clearColumnFilter={clearColumnFilter}
              />

              <TableHeader
                title="Sell ($)"
                columnKey="outPriceUSD"
                type="number"
                colWidth="11%"
                badge={{ label: "Sell", bg: "#3730a3", color: "#c7d2fe" }}
                handleSort={handleSort}
                getSortIcon={getSortIcon}
                storeItems={storeItems}
                columnFilters={columnFilters}
                activeFilterDropdown={activeFilterDropdown}
                setActiveFilterDropdown={setActiveFilterDropdown}
                handleUpdateColumnFilter={handleUpdateColumnFilter}
                clearColumnFilter={clearColumnFilter}
              />

              <TableHeader
                title="Sell (IQD)"
                columnKey="outPriceIQD"
                type="number"
                colWidth="12%"
                badge={{ label: "Sell", bg: "#3730a3", color: "#c7d2fe" }}
                handleSort={handleSort}
                getSortIcon={getSortIcon}
                storeItems={storeItems}
                columnFilters={columnFilters}
                activeFilterDropdown={activeFilterDropdown}
                setActiveFilterDropdown={setActiveFilterDropdown}
                handleUpdateColumnFilter={handleUpdateColumnFilter}
                clearColumnFilter={clearColumnFilter}
              />

              <TableHeader
                title="Supplier"
                columnKey="companyName"
                colWidth="12%"
                handleSort={handleSort}
                getSortIcon={getSortIcon}
                storeItems={storeItems}
                columnFilters={columnFilters}
                activeFilterDropdown={activeFilterDropdown}
                setActiveFilterDropdown={setActiveFilterDropdown}
                handleUpdateColumnFilter={handleUpdateColumnFilter}
                clearColumnFilter={clearColumnFilter}
              />

              <th
                style={{
                  backgroundColor: "#1e293b",
                  color: "#f8fafc",
                  padding: "12px 6px",
                  textAlign: "center",
                  width: "12%",
                  fontSize: "13px",
                  fontWeight: "700"
                }}
              >
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredItems.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  style={{
                    textAlign: "center",
                    padding: "4rem 1rem",
                    color: "#64748b",
                    backgroundColor: "#ffffff"
                  }}
                >
                  <Search size={32} style={{ margin: "0 auto 10px", color: "#cbd5e1" }} />
                  <div style={{ fontWeight: "700", fontSize: "15px", color: "#334155" }}>
                    {isLoading ? "Fetching data..." : "No items found in store"}
                  </div>
                </td>
              </tr>
            ) : (
              filteredItems.map((item) => (
                <tr
                  key={item.id}
                  style={{
                    borderBottom: "1px solid #f1f5f9",
                    backgroundColor: item.quantity === 0 ? "#fff1f2" : "transparent"
                  }}
                >
                  <td style={{ padding: "8px 6px", textAlign: "center", borderRight: "1px solid #f1f5f9" }}>
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        style={{
                          width: "48px",
                          height: "48px",
                          objectFit: "cover",
                          borderRadius: "8px",
                          cursor: "pointer",
                          border: "1px solid #cbd5e1",
                          display: "block",
                          margin: "0 auto"
                        }}
                        onClick={() => setViewImageModal(item.imageUrl)}
                      />
                    ) : (
                      <div style={{ width: "48px", height: "48px", borderRadius: "8px", backgroundColor: "#f1f5f9", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto", border: "1px solid #e2e8f0" }}>
                        <ImageIcon size={20} color="#94a3b8" />
                      </div>
                    )}
                  </td>

                  <td style={{ padding: "10px 12px", fontWeight: "700", color: "#0f172a", borderRight: "1px solid #f1f5f9", fontSize: "14px", wordBreak: "break-word" }}>
                    {item.name}
                  </td>

                  <td style={{ padding: "10px 12px", borderRight: "1px solid #f1f5f9" }}>
                    <span
                      style={{
                        padding: "4px 8px",
                        borderRadius: "6px",
                        fontSize: "13px",
                        fontWeight: "700",
                        backgroundColor: item.quantity > 0 ? "#eff6ff" : "#fee2e2",
                        color: item.quantity > 0 ? "#2563eb" : "#ef4444"
                      }}
                    >
                      {item.quantity} {item.quantity === 0 && "(Out)"}
                    </span>
                  </td>

                  <td style={{ padding: "10px 12px", borderRight: "1px solid #f1f5f9", backgroundColor: "#f0fdf4", color: "#059669", fontWeight: "700", fontSize: "14px" }}>
                    {formatUSD(item.boughtPriceUSD)}
                  </td>

                  <td style={{ padding: "10px 12px", borderRight: "1px solid #f1f5f9", backgroundColor: "#f0fdf4", color: "#059669", fontWeight: "700", fontSize: "14px" }}>
                    {formatIQD(item.boughtPriceIQD)}
                  </td>

                  <td style={{ padding: "10px 12px", borderRight: "1px solid #f1f5f9", backgroundColor: "#eef2ff", color: "#4f46e5", fontWeight: "700", fontSize: "14px" }}>
                    {formatUSD(item.outPriceUSD)}
                  </td>

                  <td style={{ padding: "10px 12px", borderRight: "1px solid #f1f5f9", backgroundColor: "#eef2ff", color: "#4f46e5", fontWeight: "700", fontSize: "14px" }}>
                    {formatIQD(item.outPriceIQD)}
                  </td>

                  <td style={{ padding: "10px 12px", borderRight: "1px solid #f1f5f9", fontSize: "13px", fontWeight: "600", wordBreak: "break-word" }}>
                    <span style={{ backgroundColor: "#f1f5f9", color: "#475569", padding: "3px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: "600" }}>
                      {item.companyName || "N/A"}
                    </span>
                  </td>

                  <td style={{ padding: "8px 6px", textAlign: "center" }}>
                    <div style={{ display: "flex", justifyContent: "center", gap: "6px" }}>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(item)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          padding: "6px 10px",
                          backgroundColor: "#f1f5f9",
                          color: "#2563eb",
                          border: "1px solid #cbd5e1",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: "700"
                        }}
                      >
                        <Edit2 size={13} style={{ marginRight: "3px" }} /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRequest(item)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          padding: "6px 8px",
                          backgroundColor: "#fef2f2",
                          color: "#dc2626",
                          border: "1px solid #fecaca",
                          borderRadius: "6px",
                          cursor: "pointer",
                          fontSize: "12px",
                          fontWeight: "700"
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot style={{ position: "sticky", bottom: 0, zIndex: 10 }}>
            <tr style={{ backgroundColor: "#f8fafc", borderTop: "2px solid #e2e8f0" }}>
              <td colSpan={2} style={{ padding: "12px", textAlign: "right", color: "#0f172a", fontWeight: "800", fontSize: "14px" }}>
                Totals:
              </td>
              <td style={{ padding: "12px", color: "#0f172a", fontWeight: "800", fontSize: "14px" }}>
                {totalQuantity}
              </td>
              <td style={{ padding: "12px", color: "#059669", fontWeight: "800", fontSize: "14px" }}>
                {formatUSD(totalBoughtUSD)}
              </td>
              <td style={{ padding: "12px", color: "#059669", fontWeight: "800", fontSize: "14px" }}>
                {formatIQD(totalBoughtIQD)}
              </td>
              <td colSpan={4}></td>
            </tr>
          </tfoot>
        </table>
      </main>

      {(isAddModalOpen || editingItem) && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.55)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 99999,
            padding: "12px"
          }}
          onClick={() => {
            setIsAddModalOpen(false);
            setEditingItem(null);
          }}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "520px",
              maxHeight: "92vh",
              overflowY: "auto",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              color: "#1e293b",
              border: "1px solid #e2e8f0"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: "14px 18px",
                borderBottom: "1px solid #f1f5f9",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: "17px", color: "#0f172a", fontWeight: "800" }}>
                  {editingItem ? "Edit Item Details" : "Add New Item"}
                </h2>
                <span style={{ fontSize: "12px", color: "#64748b" }}>
                  {editingItem ? "Update item fields and prices" : "Fill details to save into inventory"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingItem(null);
                }}
                style={{ border: "none", background: "transparent", cursor: "pointer", color: "#64748b", padding: "4px" }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} style={{ padding: "18px" }}>
              <div style={{ position: "relative", marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "700", marginBottom: "4px", color: "#334155" }}>
                  Item Name (ناوی ماددە) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cable 2.5mm / وایەر..."
                  value={itemForm.name}
                  onChange={handleNameChange}
                  onFocus={() => setShowNameSuggestions(nameSuggestions.length > 0)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 14px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "8px",
                    outline: "none",
                    fontSize: "14px",
                    color: "#0f172a",
                    fontWeight: "500",
                    background: "#ffffff"
                  }}
                />

                {showNameSuggestions && nameSuggestions.length > 0 && (
                  <div
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      right: 0,
                      backgroundColor: "#ffffff",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                      zIndex: 100,
                      marginTop: "4px",
                      maxHeight: "160px",
                      overflowY: "auto"
                    }}
                  >
                    {nameSuggestions.map((sug, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelectNameSuggestion(sug)}
                        style={{
                          padding: "8px 12px",
                          cursor: "pointer",
                          fontSize: "13px",
                          borderBottom: idx !== nameSuggestions.length - 1 ? "1px solid #f1f5f9" : "none",
                          backgroundColor: "#ffffff",
                          color: "#1e293b"
                        }}
                      >
                        <div style={{ fontWeight: "700", color: "#0f172a" }}>{sug.name}</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>
                          Supplier: {sug.companyName || "N/A"}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: "10px", marginBottom: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: "700", marginBottom: "4px", color: "#334155" }}>
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="0"
                    value={itemForm.quantity}
                    onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 14px",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      outline: "none",
                      fontSize: "14px",
                      fontWeight: "600",
                      background: "#ffffff"
                    }}
                  />
                </div>

                <div style={{ position: "relative" }}>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: "700", marginBottom: "4px", color: "#334155" }}>
                    Supplier / Company
                  </label>
                  <input
                    type="text"
                    placeholder="Company name..."
                    value={itemForm.companyName}
                    onChange={handleCompanyChange}
                    onFocus={() => setShowCompanySuggestions(companySuggestions.length > 0)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "10px 14px",
                      border: "1px solid #cbd5e1",
                      borderRadius: "8px",
                      outline: "none",
                      fontSize: "14px",
                      background: "#ffffff"
                    }}
                  />

                  {showCompanySuggestions && companySuggestions.length > 0 && (
                    <div
                      style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        right: 0,
                        backgroundColor: "#ffffff",
                        border: "1px solid #cbd5e1",
                        borderRadius: "8px",
                        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
                        zIndex: 100,
                        marginTop: "4px",
                        maxHeight: "140px",
                        overflowY: "auto"
                      }}
                    >
                      {companySuggestions.map((company, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleSelectCompanySuggestion(company)}
                          style={{
                            padding: "8px 12px",
                            cursor: "pointer",
                            fontSize: "13px",
                            borderBottom: idx !== companySuggestions.length - 1 ? "1px solid #f1f5f9" : "none",
                            backgroundColor: "#ffffff",
                            color: "#0f172a",
                            fontWeight: "600"
                          }}
                        >
                          {company}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ---------------- PRICING GRID LAYOUT ---------------- */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "10px", marginBottom: "14px" }}>
                
                {/* ROW 1: Bought ($) and Sell ($) */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", padding: "12px", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", color: "#334155", marginBottom: "4px", fontWeight: "700" }}>
                      Bought ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00 $"
                      value={itemForm.boughtPriceUSD}
                      onChange={(e) => setItemForm({ ...itemForm, boughtPriceUSD: e.target.value })}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "9px 12px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "7px",
                        color: "#0f172a",
                        fontWeight: "700",
                        fontSize: "14px",
                        background: "#ffffff"
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", color: "#334155", marginBottom: "4px", fontWeight: "700" }}>
                      Sell ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00 $"
                      value={itemForm.outPriceUSD}
                      onChange={(e) => setItemForm({ ...itemForm, outPriceUSD: e.target.value })}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "9px 12px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "7px",
                        color: "#0f172a",
                        fontWeight: "700",
                        fontSize: "14px",
                        background: "#ffffff"
                      }}
                    />
                  </div>
                </div>

                {/* ROW 2: Bought (IQD) and Sell (IQD) */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", padding: "12px", backgroundColor: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", color: "#334155", marginBottom: "4px", fontWeight: "700" }}>
                      Bought (IQD)
                    </label>
                    <input
                      type="number"
                      step="250"
                      placeholder="0 IQD"
                      value={itemForm.boughtPriceIQD}
                      onChange={(e) => setItemForm({ ...itemForm, boughtPriceIQD: e.target.value })}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "9px 12px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "7px",
                        color: "#0f172a",
                        fontWeight: "700",
                        fontSize: "14px",
                        background: "#ffffff"
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", color: "#334155", marginBottom: "4px", fontWeight: "700" }}>
                      Sell (IQD)
                    </label>
                    <input
                      type="number"
                      step="250"
                      placeholder="0 IQD"
                      value={itemForm.outPriceIQD}
                      onChange={(e) => setItemForm({ ...itemForm, outPriceIQD: e.target.value })}
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        padding: "9px 12px",
                        border: "1px solid #cbd5e1",
                        borderRadius: "7px",
                        color: "#0f172a",
                        fontWeight: "700",
                        fontSize: "14px",
                        background: "#ffffff"
                      }}
                    />
                  </div>
                </div>

              </div>
              {/* ----------------------------------------------------------- */}

              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "700", marginBottom: "6px", color: "#334155" }}>
                  Item Photo
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageCapture}
                  style={{ display: "none" }}
                  id="camera-snap-edit"
                />

                {!base64Image ? (
                  <label
                    htmlFor="camera-snap-edit"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      border: "2px dashed #cbd5e1",
                      padding: "14px",
                      borderRadius: "8px",
                      cursor: "pointer",
                      backgroundColor: "#f8fafc",
                      color: "#475569",
                      fontSize: "13px",
                      fontWeight: "600"
                    }}
                  >
                    {isCompressingImg ? (
                      <>
                        <Loader2 size={16} style={{ animation: "spin 1s linear infinite" }} />
                        <span>Compressing photo...</span>
                      </>
                    ) : (
                      <>
                        <Camera size={18} color="#3b82f6" />
                        <span>Take Photo or Upload Image</span>
                      </>
                    )}
                  </label>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <div style={{ position: "relative", border: "1px solid #e2e8f0", borderRadius: "8px", overflow: "hidden" }}>
                      <img src={base64Image} alt="Preview" style={{ width: "75px", height: "75px", objectFit: "cover", display: "block" }} />
                      <button
                        type="button"
                        onClick={() => {
                          setBase64Image(null);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                        style={{
                          position: "absolute",
                          top: "3px",
                          right: "3px",
                          backgroundColor: "rgba(15, 23, 42, 0.7)",
                          color: "#ffffff",
                          border: "none",
                          borderRadius: "9999px",
                          width: "20px",
                          height: "20px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer"
                        }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                    <span style={{ fontSize: "12px", color: "#059669", fontWeight: "700" }}>✓ Photo ready for saving</span>
                  </div>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingItem(null);
                  }}
                  style={{
                    padding: "9px 16px",
                    backgroundColor: "#f1f5f9",
                    color: "#475569",
                    border: "none",
                    borderRadius: "8px",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "700"
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isCompressingImg}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "9px 18px",
                    backgroundColor: "#2563eb",
                    color: "#ffffff",
                    border: "none",
                    borderRadius: "8px",
                    cursor: (isSubmitting || isCompressingImg) ? "wait" : "pointer",
                    fontWeight: "700",
                    fontSize: "13px"
                  }}
                >
                  {isSubmitting && <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} />}
                  <span>{editingItem ? "Update Item" : "Save Item"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmDialog && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999999,
            padding: "16px"
          }}
          onClick={() => setConfirmDialog(null)}
        >
          <div
            style={{
              backgroundColor: "#ffffff",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "400px",
              padding: "20px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              textAlign: "center"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "50%",
                backgroundColor: confirmDialog.type === "delete" ? "#fee2e2" : "#dbeafe",
                color: confirmDialog.type === "delete" ? "#dc2626" : "#2563eb",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 12px auto"
              }}
            >
              {confirmDialog.type === "delete" ? <AlertTriangle size={24} /> : <Check size={24} />}
            </div>

            <h3 style={{ margin: "0 0 8px 0", fontSize: "17px", color: "#0f172a", fontWeight: "800" }}>
              {confirmDialog.title}
            </h3>
            <p style={{ margin: "0 0 18px 0", fontSize: "14px", color: "#64748b", lineHeight: "1.4" }}>
              {confirmDialog.message}
            </p>

            <div style={{ display: "flex", justifyContent: "center", gap: "10px" }}>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                style={{
                  padding: "9px 18px",
                  backgroundColor: "#f1f5f9",
                  color: "#475569",
                  border: "none",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "14px",
                  fontWeight: "700"
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={confirmDialog.type === "delete" ? executeDeleteItem : executeSaveItem}
                style={{
                  padding: "9px 20px",
                  backgroundColor: confirmDialog.type === "delete" ? "#dc2626" : "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  cursor: isSubmitting ? "wait" : "pointer",
                  fontSize: "14px",
                  fontWeight: "700"
                }}
              >
                {isSubmitting ? "Processing..." : "Yes, Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}

      {viewImageModal && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(15, 23, 42, 0.8)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 999999,
            padding: "16px"
          }}
          onClick={() => setViewImageModal(null)}
        >
          <div style={{ position: "relative", maxWidth: "90vw", maxHeight: "90vh" }}>
            <img
              src={viewImageModal}
              alt="Preview"
              style={{
                width: "100%",
                height: "auto",
                maxHeight: "85vh",
                borderRadius: "8px",
                objectFit: "contain"
              }}
            />
            <button
              onClick={() => setViewImageModal(null)}
              style={{
                position: "absolute",
                top: "-12px",
                right: "-12px",
                backgroundColor: "#ffffff",
                color: "#0f172a",
                border: "none",
                borderRadius: "9999px",
                width: "30px",
                height: "30px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                boxShadow: "0 2px 6px rgba(0,0,0,0.25)"
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}