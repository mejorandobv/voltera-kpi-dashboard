import { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  selectSelectedSuppliers,
  selectAvailableSuppliers,
  selectSuppliersLoading,
  setSelectedSuppliers,
} from '../store/slices/filtersSlice';

const SupplierSelector = () => {
  const dispatch = useDispatch();
  const selectedSuppliers = useSelector(selectSelectedSuppliers);
  const availableSuppliers = useSelector(selectAvailableSuppliers);
  const isLoading = useSelector(selectSuppliersLoading);
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredSuppliers = availableSuppliers.filter(supplier =>
    supplier.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isAllSelected = selectedSuppliers.length === 0;
  const selectedCount = isAllSelected ? availableSuppliers.length : selectedSuppliers.length;
  const totalCount = availableSuppliers.length;

  const handleSelectAll = () => {
    dispatch(setSelectedSuppliers([]));
  };

  const handleToggleSupplier = (supplierId) => {
    if (isAllSelected) {
      // If all selected, clicking one supplier selects only that one
      dispatch(setSelectedSuppliers([supplierId]));
    } else if (selectedSuppliers.includes(supplierId)) {
      // Remove supplier
      const newSelection = selectedSuppliers.filter(id => id !== supplierId);
      dispatch(setSelectedSuppliers(newSelection));
    } else {
      // Add supplier
      dispatch(setSelectedSuppliers([...selectedSuppliers, supplierId]));
    }
  };

  const getButtonText = () => {
    if (isLoading) return 'Loading...';
    if (isAllSelected) return `🏢 All Suppliers`;
    if (selectedSuppliers.length === 1) {
      const supplier = availableSuppliers.find(s => s.supplier_id === selectedSuppliers[0]);
      return `🏢 ${supplier?.name || 'Unknown'}`;
    }
    return `🏢 ${selectedCount} of ${totalCount} suppliers`;
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={isLoading}
        className={`
          px-4 py-2 text-sm font-medium rounded-lg
          transition-all duration-200 flex items-center gap-2
          ${isLoading 
            ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
            : isAllSelected
              ? 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300'
              : 'bg-blue-100 text-blue-700 hover:bg-blue-200 border border-blue-300'
          }
        `}
      >
        <span>{getButtonText()}</span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && !isLoading && (
        <div className="absolute left-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
          <div className="p-3 border-b border-gray-200">
            <input
              type="text"
              placeholder="Search suppliers..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="max-h-64 overflow-y-auto">
            <div
              className={`
                px-4 py-2 transition-colors
                ${isAllSelected ? 'bg-blue-50' : 'hover:bg-gray-50'}
              `}
            >
              <label className="flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAllSelected}
                  onChange={handleSelectAll}
                  className="mr-3 h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <div className="flex-1">
                  <span className="text-sm font-medium text-gray-900">All Suppliers</span>
                  <span className="ml-2 text-xs text-gray-500">
                    ({availableSuppliers.reduce((sum, s) => sum + s.leadCount, 0)} leads)
                  </span>
                </div>
              </label>
            </div>

            {isAllSelected && (
              <div className="px-4 py-2 bg-blue-50 text-sm text-blue-700 border-t border-blue-100">
                All suppliers are currently selected
              </div>
            )}
            
            {filteredSuppliers.map((supplier) => {
              const isSelected = selectedSuppliers.includes(supplier.supplier_id);
              
              return (
                <div
                  key={supplier.supplier_id}
                  className={`
                    px-4 py-2 transition-colors
                    ${isAllSelected 
                      ? 'opacity-60 hover:bg-gray-50' 
                      : isSelected 
                        ? 'bg-blue-50' 
                        : 'hover:bg-gray-50'
                    }
                  `}
                >
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleSupplier(supplier.supplier_id)}
                      className={`
                        mr-3 h-4 w-4 rounded focus:ring-blue-500
                        ${isAllSelected 
                          ? 'text-gray-400 border-gray-300' 
                          : 'text-blue-600'
                        }
                      `}
                    />
                    <div className="flex-1">
                      <span className={`text-sm font-medium ${isAllSelected ? 'text-gray-600' : 'text-gray-900'}`}>
                        {supplier.name}
                      </span>
                      <span className="ml-2 text-xs text-gray-500">({supplier.leadCount} leads)</span>
                    </div>
                  </label>
                </div>
              );
            })}
          </div>

          {filteredSuppliers.length === 0 && (
            <div className="px-4 py-8 text-center text-sm text-gray-500">
              No suppliers found
            </div>
          )}

          <div className="p-3 border-t border-gray-200 flex justify-end gap-2">
            <button
              onClick={() => dispatch(setSelectedSuppliers([]))}
              className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800 transition-colors"
            >
              Clear
            </button>
            <button
              onClick={() => setIsOpen(false)}
              className="px-4 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
            >
              Apply
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SupplierSelector;