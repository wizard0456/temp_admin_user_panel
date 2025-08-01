import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { FaAngleDoubleLeft, FaAngleDoubleRight, FaEye, FaTrashAlt, FaSearch, FaFilter, FaGift, FaEdit } from "react-icons/fa";
import ReactPaginate from 'react-paginate';
import Modal from 'react-modal';
import { useSelector } from 'react-redux';
import { selectUser } from '../reducers/authSlice';
import { API_Endpoint } from '../utilities/constants';
import { useApiCall } from '../utilities/useApiCall';
import { toast } from 'react-toastify';
import { Slide } from 'react-toastify';
import Loading from '../components/Loading';
import ConfirmationModal from '../components/ConfirmationModal';
import ModernTable from '../components/ModernTable';
import { formatDate } from '../utilities/dateUtils';

const Coupons = () => {
    const [coupons, setCoupons] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filter, setFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCoupon, setSelectedCoupon] = useState(null);
    const [couponDetailsModalOpen, setCouponDetailsModalOpen] = useState(false);
    const [couponDetailsLoading, setCouponDetailsLoading] = useState(false);
    const [confirmationModalOpen, setConfirmationModalOpen] = useState(false);
    const [couponToDelete, setCouponToDelete] = useState(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const user = useSelector(selectUser);
    const makeApiCall = useApiCall();
    const abortController = useRef(null);
    const navigate = useNavigate();

    const Per_Page = 10;

    useEffect(() => {
        if (user.token) {
            makeApiCall(fetchCoupons, currentPage, filter, searchQuery);
        }
    }, [currentPage, filter, searchQuery, user.token, makeApiCall]);

    const fetchCoupons = async (page, filter, searchQuery) => {
        try {
            setLoading(true);
            if (abortController.current) {
                abortController.current.abort();
            }
            abortController.current = new AbortController();

            let url = `${API_Endpoint}admin/coupons?page=${page}&per_page=${Per_Page}`;
            if (filter !== 'all') {
                url += `&is_active=${filter}`;
            }
            if (searchQuery) {
                url += `&search=${searchQuery}`;
            }

            const response = await axios.get(url, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                },
                signal: abortController.current.signal,
            });
            setCoupons(response.data.data || []);
            setCurrentPage(response.data.current_page || 1);
            setTotalPages(response.data.last_page || 1);
            setLoading(false);
        } catch (error) {
            if (error.name !== 'AbortError') {
                console.error('Error fetching coupons:', error);
                setLoading(false);
                toast.error('Error fetching coupons', {
                    position: "top-right",
                    autoClose: 3000,
                    hideProgressBar: true,
                    closeOnClick: true,
                    pauseOnHover: false,
                    draggable: false,
                    progress: undefined,
                    theme: "light",
                    transition: Slide,
                });
            }
        }
    };

    const fetchCouponDetails = async (couponId) => {
        try {
            setCouponDetailsLoading(true);
            const response = await axios.get(`${API_Endpoint}admin/coupons/${couponId}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setSelectedCoupon(response.data);
            setCouponDetailsLoading(false);
        } catch (error) {
            console.error('Error fetching coupon details:', error);
            setCouponDetailsLoading(false);
        }
    };

    const handlePageChange = (data) => {
        setCurrentPage(data.selected + 1);
    };

    const handleFilterChange = (newFilter) => {
        setFilter(newFilter);
        setCurrentPage(1);
    };

    const handleSearchChange = (e) => {
        setSearchQuery(e.target.value);
        setCurrentPage(1);
    };

    const openConfirmationModal = (coupon) => {
        setCouponToDelete(coupon);
        setConfirmationModalOpen(true);
    };

    const closeConfirmationModal = () => {
        setConfirmationModalOpen(false);
        setCouponToDelete(null);
    };

    const handleDeleteCoupon = async () => {
        if (!couponToDelete) return;

        try {
            setIsDeleting(true);
            await axios.delete(`${API_Endpoint}admin/coupons/${couponToDelete.id}`, {
                headers: {
                    'Authorization': `Bearer ${user.token}`
                }
            });
            setIsDeleting(false);
            makeApiCall(fetchCoupons, currentPage, filter);
            closeConfirmationModal();
            toast.success('Coupon deleted successfully', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        } catch (error) {
            console.error('Error deleting coupon:', error);
            setIsDeleting(false);
            toast.error('Error deleting coupon', {
                position: "top-right",
                autoClose: 3000,
                hideProgressBar: true,
                closeOnClick: true,
                pauseOnHover: false,
                draggable: false,
                progress: undefined,
                theme: "light",
                transition: Slide,
            });
        }
    };

    const openCouponDetailsModal = (coupon) => {
        fetchCouponDetails(coupon.id);
        setCouponDetailsModalOpen(true);
    };

    const closeCouponDetailsModal = () => {
        setCouponDetailsModalOpen(false);
        setSelectedCoupon(null);
    };

    const getStatusBadge = (status) => {
        return (
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                status === 'active' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
            }`}>
                {status === 'active' ? 'Active' : 'Inactive'}
            </span>
        );
    };

    // Table headers configuration
    const tableHeaders = [
        {
            key: 'code',
            label: 'Coupon',
            subtitle: 'Coupon Details',
            icon: <FaGift className="w-5 h-5 text-white" />,
            render: (value, row) => (
                <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                        <FaGift className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <p className="font-semibold text-gray-900">{row.code}</p>
                        <p className="text-sm text-gray-500">ID: {row.id}</p>
                    </div>
                </div>
            )
        },
        {
            key: 'discount',
            label: 'Discount',
            subtitle: 'Discount Value',
            render: (value, row) => (
                <p className="text-gray-900 font-medium">{row.discount}%</p>
            )
        },
        {
            key: 'valid_from',
            label: 'Valid From',
            subtitle: 'Start Date',
            isDate: true
        },
        {
            key: 'valid_until',
            label: 'Valid Until',
            subtitle: 'End Date',
            isDate: true
        },
        {
            key: 'status',
            label: 'Status',
            subtitle: 'Coupon Status',
            render: (value, row) => getStatusBadge(row.status)
        }
    ];

    // Table actions
    const tableActions = [
        {
            icon: <FaEye className="w-4 h-4" />,
            onClick: openCouponDetailsModal,
            className: "text-blue-600 hover:bg-blue-50",
            title: "View Details"
        },
        {
            icon: <FaEdit className="w-4 h-4" />,
            onClick: () => navigate(`/update-coupons?id=${selectedCoupon?.id}`),
            className: "text-green-600 hover:bg-green-50",
            title: "Edit Coupon"
        },
        {
            icon: <FaTrashAlt className="w-4 h-4" />,
            onClick: openConfirmationModal,
            className: "text-red-600 hover:bg-red-50",
            title: "Delete Coupon"
        }
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50 p-6">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">Coupon Management</h1>
                        <p className="text-gray-600">Manage discount coupons and promotions</p>
                    </div>
                    <Link to="/add-coupons" className="btn-primary flex items-center space-x-2">
                        <FaGift className="w-4 h-4" />
                        <span>Add Coupon</span>
                    </Link>
                </div>

                {/* Search and Filters */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
                    <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
                        {/* Search */}
                        <div className="relative flex-1 max-w-md">
                            <FaSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                            <input
                                type="text"
                                placeholder="Search coupons by code..."
                                value={searchQuery}
                                onChange={handleSearchChange}
                                className="modern-input pl-10"
                            />
                        </div>

                        {/* Filters */}
                        <div className="flex items-center space-x-2">
                            <FaFilter className="text-gray-500 w-4 h-4" />
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'all' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('all')}
                            >
                                All Coupons
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'active' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('active')}
                            >
                                Active
                            </button>
                            <button
                                className={`px-4 py-2 rounded-xl font-medium transition-all duration-200 ${
                                    filter === 'inactive' 
                                        ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg' 
                                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                                }`}
                                onClick={() => handleFilterChange('inactive')}
                            >
                                Inactive
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Coupons Table */}
            <ModernTable
                headers={tableHeaders}
                data={coupons}
                loading={loading}
                emptyMessage="No coupons found. Try adjusting your search or filter criteria."
                emptyIcon={FaGift}
                actions={tableActions}
            />

            {/* Pagination */}
            {!loading && coupons.length > 0 && (
                <div className="mt-6">
                    <ReactPaginate
                        previousLabel={<FaAngleDoubleLeft />}
                        nextLabel={<FaAngleDoubleRight />}
                        pageCount={totalPages}
                        onPageChange={handlePageChange}
                        containerClassName="pagination"
                        pageClassName=""
                        pageLinkClassName=""
                        previousClassName=""
                        previousLinkClassName=""
                        nextClassName=""
                        nextLinkClassName=""
                        activeClassName="active"
                        disabledClassName="disabled"
                    />
                </div>
            )}

            {/* Modals */}
            <ConfirmationModal
                isOpen={confirmationModalOpen}
                onRequestClose={closeConfirmationModal}
                onConfirm={handleDeleteCoupon}
                message="Are you sure you want to delete this coupon? This action cannot be undone."
                isDeleting={isDeleting}
            />

            <Modal
                isOpen={couponDetailsModalOpen}
                onRequestClose={closeCouponDetailsModal}
                contentLabel="Coupon Details"
                className="modern-modal"
            >
                {couponDetailsLoading ? (
                    <div className="flex justify-center items-center py-8">
                        <Loading />
                    </div>
                ) : (
                    selectedCoupon && (
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 mb-6">Coupon Details</h2>
                            <div className="space-y-4">
                                <div className="flex items-center space-x-4">
                                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                                        <FaGift className="w-8 h-8 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-gray-900">{selectedCoupon.code}</h3>
                                        <p className="text-gray-500">Coupon ID: {selectedCoupon.id}</p>
                                    </div>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Code</p>
                                        <p className="text-gray-900 font-mono">{selectedCoupon.code}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Discount</p>
                                        <p className="text-gray-900 font-semibold">{selectedCoupon.discount}%</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Valid From</p>
                                        <p className="text-gray-900">{formatDate(selectedCoupon.valid_from)}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Valid Until</p>
                                        <p className="text-gray-900">{formatDate(selectedCoupon.valid_until)}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Status</p>
                                        <p className={`font-medium ${selectedCoupon.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
                                            {selectedCoupon.status === 'active' ? 'Active' : 'Inactive'}
                                        </p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Usage Limit</p>
                                        <p className="text-gray-900">{selectedCoupon.usage_limit || 'Unlimited'}</p>
                                    </div>
                                    <div className="bg-gray-50 rounded-lg p-4 md:col-span-2">
                                        <p className="text-sm font-medium text-gray-500 mb-1">Description</p>
                                        <p className="text-gray-900">{selectedCoupon.description || 'No description available'}</p>
                                    </div>
                                </div>
                            </div>
                            
                            <div className="flex justify-end space-x-3 mt-6">
                                <button
                                    onClick={closeCouponDetailsModal}
                                    className="btn-secondary"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    )
                )}
            </Modal>
        </div>
    );
};

export default Coupons;