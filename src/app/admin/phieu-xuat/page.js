'use client';
import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { FileOutput, Eye, Check, X, Truck, Clock, CheckCircle, XCircle, FileCheck, Printer, Edit2, Save, RotateCcw, Plus, Search, Trash2 } from 'lucide-react';
import { useToast } from '@/components/Toast';

const statusConfig = {
    cho_duyet: { label: 'Chờ duyệt', badge: 'badge-warning', icon: Clock },
    da_ky: { label: 'Đã ký', badge: 'badge-info', icon: FileCheck },
    da_xuat: { label: 'Đã xuất', badge: 'badge-success', icon: CheckCircle },
    tu_choi: { label: 'Từ chối', badge: 'badge-danger', icon: XCircle },
};

const normalizeLoai = (v) =>
    (v === 'sua_che' || v === 'sua_chua' ? 'sua_che' : v === 'tieu_hao' ? 'tieu_hao' : 'all');

const pxLoaiOf = (px) => (px.loai_vat_tu === 'sua_che' ? 'sua_che' : 'tieu_hao');

function PhieuXuatAdminPage() {
    const [phieuXuats, setPhieuXuats] = useState([]);
    const [kiHocs, setKiHocs] = useState([]);
    const [selectedKi, setSelectedKi] = useState('');
    const [loading, setLoading] = useState(true);
    const [detail, setDetail] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [editedDetails, setEditedDetails] = useState({}); // { pxct_id: quantity }
    const [saving, setSaving] = useState(false);
    // Add material modal
    const [addVtModal, setAddVtModal] = useState(false);
    const [allVatTus, setAllVatTus] = useState([]);
    const [addVtSearch, setAddVtSearch] = useState('');
    const [newItems, setNewItems] = useState({}); // { vat_tu_id: so_luong }
    const [addingSaving, setAddingSaving] = useState(false);
    const [loadingData, setLoadingData] = useState(false);
    const addToast = useToast();
    const searchParams = useSearchParams();
    const [loaiFilter, setLoaiFilter] = useState(() => normalizeLoai(searchParams.get('loai')));
    // Extra (ngoài dự trù) modal - chỉ Admin được tạo
    const [extraModal, setExtraModal] = useState(false);
    const [extraLoading, setExtraLoading] = useState(false);
    const [extraGiaoViens, setExtraGiaoViens] = useState([]);
    const [extraGvId, setExtraGvId] = useState('');
    const [extraPhanCongs, setExtraPhanCongs] = useState([]);
    const [extraMonHocs, setExtraMonHocs] = useState([]);
    const [extraLops, setExtraLops] = useState([]);
    const [extraNganhs, setExtraNganhs] = useState([]);
    const [extraVatTus, setExtraVatTus] = useState([]);
    const [extraSelectedTargets, setExtraSelectedTargets] = useState([]);
    const [extraManualMon, setExtraManualMon] = useState('');
    const [extraManualLop, setExtraManualLop] = useState('');
    const [extraNganhFilter, setExtraNganhFilter] = useState('all');
    const [extraSearch, setExtraSearch] = useState('');
    const [extraQuantities, setExtraQuantities] = useState({});
    const [extraNote, setExtraNote] = useState('');
    const [extraSubmitting, setExtraSubmitting] = useState(false);

    // Menu "Phiếu xuất > ..." dẫn vào cùng trang với ?loai= → đồng bộ tab lọc
    useEffect(() => {
        setLoaiFilter(normalizeLoai(searchParams.get('loai')));
    }, [searchParams]);

    useEffect(() => {
        fetch('/api/ki-hoc').then(r => r.json()).then(data => {
            setKiHocs(data);
            if (data.length > 0) setSelectedKi(data[0].id.toString());
            setLoading(false);
        });
    }, []);

    const fetchData = async (silent) => {
        if (!selectedKi) return;
        if (!silent) setLoadingData(true);
        try {
            const res = await fetch(`/api/phieu-xuat?ki_id=${selectedKi}`);
            const data = await res.json();
            setPhieuXuats(data);
        } catch {
            if (!silent) setPhieuXuats([]);
        } finally {
            if (!silent) setLoadingData(false);
        }
    };

    const fetchAllVatTus = async () => {
        if (!selectedKi) return;
        const res = await fetch(`/api/vat-tu?ki_id=${selectedKi}`);
        const data = await res.json();
        setAllVatTus(data);
    };

    useEffect(() => { if (selectedKi) { fetchData(); fetchAllVatTus(); } }, [selectedKi]);

    const viewDetail = async (px) => {
        const res = await fetch(`/api/phieu-xuat?id=${px.id}`);
        const data = await res.json();
        setDetail(data);
        setIsEditing(false);
        setEditedDetails({});
    };

    const handleAddNewItems = async () => {
        if (!detail) return;
        const items = Object.entries(newItems).filter(([_, qty]) => qty > 0).map(([vtId, qty]) => ({ vat_tu_id: parseInt(vtId), so_luong: qty }));
        if (items.length === 0) { addToast('Chưa chọn vật tư nào', 'info'); return; }
        setAddingSaving(true);
        try {
            const res = await fetch('/api/phieu-xuat', {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: detail.id, new_items: items })
            });
            const result = await res.json();
            if (!res.ok) { addToast(result.error || 'Lỗi', 'error'); }
            else {
                addToast(`Đã thêm ${items.length} vật tư vào phiếu`, 'success');
                setAddVtModal(false); setNewItems({}); setAddVtSearch('');
                const r2 = await fetch(`/api/phieu-xuat?id=${detail.id}`); setDetail(await r2.json());
                fetchData(true);
            }
        } catch (e) { addToast('Lỗi kết nối', 'error'); }
        setAddingSaving(false);
    };

    const handleDeleteChiTiet = async (ctId, tenVt) => {
        if (!confirm(`Xóa "${tenVt}" khỏi phiếu xuất?`)) return;
        try {
            const res = await fetch('/api/phieu-xuat', {
                method: 'PUT', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id: detail.id, chi_tiet: [{ id: ctId, so_luong: 0 }] })
            });
            if (res.ok) {
                addToast('Đã xóa vật tư khỏi phiếu', 'success');
                const r2 = await fetch(`/api/phieu-xuat?id=${detail.id}`); setDetail(await r2.json());
                fetchData(true);
            } else { const d = await res.json(); addToast(d.error || 'Lỗi', 'error'); }
        } catch (e) { addToast('Lỗi kết nối', 'error'); }
    };

    const handleSaveAdjustments = async () => {
        if (!detail) return;
        setSaving(true);
        try {
            const chiTietPayload = Object.entries(editedDetails).map(([id, qty]) => ({
                id: parseInt(id),
                so_luong: qty
            }));

            if (chiTietPayload.length === 0) {
                addToast('Không có thay đổi nào để lưu', 'info');
                setIsEditing(false);
                setSaving(false);
                return;
            }

            const res = await fetch('/api/phieu-xuat', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: detail.id,
                    chi_tiet: chiTietPayload
                })
            });

            const result = await res.json();

            if (!res.ok) {
                addToast(result.error || 'Không thể lưu điều chỉnh', 'error');
            } else {
                addToast('Đã cập nhật số lượng vật tư thành công', 'success');
                setIsEditing(false);
                setEditedDetails({});
                // Reload detail
                const detailRes = await fetch(`/api/phieu-xuat?id=${detail.id}`);
                const detailData = await detailRes.json();
                setDetail(detailData);
                fetchData(true);
            }
        } catch (err) {
            addToast('Lỗi khi kết nối server', 'error');
        }
        setSaving(false);
    };

    const updateStatus = async (id, trang_thai) => {
        try {
            const res = await fetch('/api/phieu-xuat', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, trang_thai }),
            });
            
            if (!res.ok) {
                const errorData = await res.json();
                addToast(errorData.error || 'Lỗi hệ thống', 'error');
                return;
            }

            addToast(`Cập nhật: ${statusConfig[trang_thai].label}`, 'success');
            fetchData(true);
            setDetail(null);
        } catch (err) {
            addToast('Lỗi kết nối đến máy chủ', 'error');
        }
    };

    const getPrintHTML = (data) => {
        const rows = data.chi_tiet.map((ct, i) => `
            <tr>
                <td style="text-align:center">${i + 1}</td>
                <td>${ct.ten_vat_tu}</td>
                <td>${ct.yeu_cau_ky_thuat || ''}</td>
                <td style="text-align:center">${ct.don_vi_tinh}</td>
                <td style="text-align:center">${ct.so_luong}</td>
                <td></td>
            </tr>
        `).join('');

        const emptyRows = Array.from({ length: Math.max(0, 8 - data.chi_tiet.length) }).map(() => `
            <tr>
                <td style="color:transparent">-</td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
                <td></td>
            </tr>
        `).join('');

        const copyHTML = `
            <div style="padding: 10px; margin-bottom: 20px; page-break-inside: avoid;">
                <div style="text-align: center; margin-bottom: 15px;">
                    <p style="font-size: 11pt; text-transform: uppercase;">UBND THÀNH PHỐ HỒ CHÍ MINH</p>
                    <p style="font-size: 11pt; font-weight: bold; text-transform: uppercase;">TRƯỜNG CAO ĐẲNG NGHỀ VIỆT NAM – SINGAPORE</p>
                    <p>***************************************</p>
                    <h2 style="font-size: 16pt; font-weight: bold; margin: 15px 0; text-transform: uppercase;">${data.loai_vat_tu === 'sua_che' || data.bien_ban_id ? 'Phiếu xuất vật tư cho sửa chữa' : 'Phiếu xuất vật tư cho đào tạo'}</h2>
                </div>

                <table style="width: 100%; margin-bottom: 10px; border-collapse: collapse;">
                    <tr>
                        <td style="width: 60%; vertical-align: top; padding: 5px; border: none;">
                            <p>Tên người đề nghị: <span style="border-bottom: 1px dotted #000; flex: 1; display: inline-block; min-width: 250px;">${data.ten_gv}</span></p>
                            <p style="margin-top: 5px;">Chức vụ: <span style="border-bottom: 1px dotted #000; flex: 1; display: inline-block; min-width: 320px;">Giảng viên</span></p>
                            <p style="margin-top: 5px;">Phòng (Khoa): <span style="border-bottom: 1px dotted #000; flex: 1; display: inline-block; min-width: 285px;">Điện - Điện tử</span></p>
                        </td>
                        <td style="width: 40%; vertical-align: top; padding: 5px; border: none;">
                            <p>Lớp: <span style="border-bottom: 1px dotted #000; flex: 1; display: inline-block; min-width: 200px;">${data.ten_lop || '....................'}</span></p>
                            <p style="margin-top: 5px;">Sĩ số: <span style="border-bottom: 1px dotted #000; flex: 1; display: inline-block; min-width: 195px;">${data.si_so || '......'}</span></p>
                            <p style="margin-top: 5px;">Môn: <span style="border-bottom: 1px dotted #000; flex: 1; display: inline-block; min-width: 198px;">${data.ten_mon || '....................'}${data.so_bien_ban ? ` (BB: ${data.so_bien_ban})` : (data.bien_ban_id ? ` (BB #${data.bien_ban_id})` : '')}</span></p>
                        </td>
                    </tr>
                </table>

                <table style="width: 100%; border-collapse: collapse; margin-bottom: 15px;">
                    <thead>
                        <tr style="background: #f8f9fa;">
                            <th style="border: 1px solid #000; padding: 5px; width: 40px; text-align: center;">TT</th>
                            <th style="border: 1px solid #000; padding: 5px; text-align: center;">Tên vật tư</th>
                            <th style="border: 1px solid #000; padding: 5px; text-align: center; width: 120px;">Mã(hiệu)</th>
                            <th style="border: 1px solid #000; padding: 5px; width: 60px; text-align: center;">ĐVT</th>
                            <th style="border: 1px solid #000; padding: 5px; width: 80px; text-align: center;">Số lượng</th>
                            <th style="border: 1px solid #000; padding: 5px; text-align: center; width: 150px;">Ghi chú</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows}
                        ${emptyRows}
                    </tbody>
                </table>

                <div style="text-align: right; font-style: italic; margin-bottom: 40px;">
                    Bình Dương, Ngày ........ tháng ........ năm ............
                </div>

                <table style="width: 100%; border-collapse: collapse; text-align: center;">
                    <tr>
                        <td style="width: 50%; padding: 10px; height: 120px; vertical-align: top; border: none;">
                            <p style="font-weight: bold;">Trưởng khoa</p>
                        </td>
                        <td style="width: 50%; padding: 10px; height: 120px; vertical-align: top; position: relative; border: none;">
                            <p style="font-weight: bold;">Người đề nghị</p>
                            <p style="position: absolute; bottom: 10px; left: 0; right: 0; font-weight: bold;">${data.ten_gv}</p>
                        </td>
                    </tr>
                </table>
                <div style="text-align: center; font-size: 10pt; font-style: italic; margin-top: 20px; opacity: 0.6;">
                    Phần mềm quản lý vật tư Khoa Điện - Điện tử
                </div>
            </div>
        `;

        return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>Phiếu Xuất Vật Tư - ${data.ten_gv}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Times New Roman', serif; font-size: 11pt; color: #000; padding: 15mm; }
        table { border-collapse: collapse; }
        th, td { border: 1px solid #000; padding: 4px 8px; }
        h2 { margin-top: 0; }
        p { margin: 0; }
        @media print {
            body { padding: 5mm; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>
    ${copyHTML}
</body>
</html>`;
    };

    const generatePDF = async (pxId) => {
        const printWindow = window.open('', '_blank');
        if (!printWindow) {
            addToast('Vui lòng cho phép popup để in phiếu', 'error');
            return;
        }
        printWindow.document.write('<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Đang tải...</title></head><body style="font-family:sans-serif;padding:24px;">Đang tải trang in phiếu xuất...</body></html>');
        printWindow.document.close();
        try {
            const res = await fetch(`/api/phieu-xuat?id=${pxId}`);
            const data = await res.json();
            if (data.error) {
                printWindow.close();
                addToast(data.error, 'error');
                return;
            }
            const html = getPrintHTML(data);
            printWindow.document.open();
            printWindow.document.write(html);
            printWindow.document.close();
            printWindow.focus();
            setTimeout(() => {
                try {
                    printWindow.print();
                } catch {
                    // Ignore print error
                }
            }, 300);
        } catch {
            try { printWindow.close(); } catch { }
            addToast('Không thể tải phiếu xuất để in', 'error');
        }
    };

    const openExtraModal = async () => {
        if (!selectedKi) return;
        setExtraModal(true);
        setExtraGvId('');
        setExtraPhanCongs([]);
        setExtraSelectedTargets([]);
        setExtraManualMon('');
        setExtraManualLop('');
        setExtraNganhFilter('all');
        setExtraSearch('');
        setExtraQuantities({});
        setExtraNote('');
        setExtraLoading(true);
        try {
            const [gvData, vtData, nganhData, monData, lopData] = await Promise.all([
                fetch('/api/giao-vien').then(r => r.json()),
                fetch(`/api/vat-tu?ki_id=${selectedKi}`).then(r => r.json()),
                fetch('/api/nganh').then(r => r.json()),
                fetch('/api/mon-hoc').then(r => r.json()),
                fetch('/api/lop').then(r => r.json()),
            ]);
            setExtraGiaoViens(Array.isArray(gvData) ? gvData : []);
            setExtraVatTus((Array.isArray(vtData) ? vtData : []).filter(v => (v.loai_vat_tu || 'tieu_hao') === 'tieu_hao'));
            setExtraNganhs(Array.isArray(nganhData) ? nganhData : []);
            setExtraMonHocs(Array.isArray(monData) ? monData : []);
            setExtraLops(Array.isArray(lopData) ? lopData : []);
        } catch {
            addToast('Không thể tải dữ liệu tạo phiếu ngoài dự trù', 'error');
        }
        setExtraLoading(false);
    };

    const handleExtraGvChange = async (gvId) => {
        setExtraGvId(gvId);
        setExtraSelectedTargets([]);
        if (!gvId || !selectedKi) {
            setExtraPhanCongs([]);
            return;
        }
        try {
            const pcData = await fetch(`/api/phan-cong?ki_id=${selectedKi}&giao_vien_id=${gvId}`).then(r => r.json());
            setExtraPhanCongs(Array.isArray(pcData) ? pcData : []);
        } catch {
            setExtraPhanCongs([]);
        }
    };

    const toggleExtraTarget = (pc) => {
        const key = `${pc.mon_hoc_id}-${pc.lop_id}`;
        setExtraSelectedTargets(prev => {
            const exists = prev.some(t => t.key === key);
            if (exists) return prev.filter(t => t.key !== key);
            const next = [...prev, {
                key,
                mon_hoc_id: pc.mon_hoc_id,
                lop_id: pc.lop_id,
                ten_mon: pc.ten_mon,
                ten_lop: pc.ten_lop,
                lop_nganh_id: pc.lop_nganh_id || null,
                ten_nganh: pc.ten_nganh || '',
            }];
            if (prev.length === 0 && pc.lop_nganh_id) {
                setExtraNganhFilter(pc.lop_nganh_id.toString());
            }
            return next;
        });
    };

    const addManualExtraTarget = () => {
        if (!extraManualMon || !extraManualLop) {
            addToast('Vui lòng chọn đủ Môn học và Lớp', 'error');
            return;
        }
        const mon = extraMonHocs.find(m => m.id === parseInt(extraManualMon));
        const lop = extraLops.find(l => l.id === parseInt(extraManualLop));
        if (!mon || !lop) return;
        const key = `${mon.id}-${lop.id}`;
        if (extraSelectedTargets.some(t => t.key === key)) {
            addToast('Môn và lớp này đã được chọn', 'error');
            return;
        }
        setExtraSelectedTargets(prev => [...prev, {
            key,
            mon_hoc_id: mon.id,
            lop_id: lop.id,
            ten_mon: mon.ten_mon,
            ten_lop: lop.ten_lop,
            lop_nganh_id: lop.nganh_id || null,
            ten_nganh: lop.ten_nganh || '',
        }]);
        if (extraSelectedTargets.length === 0 && lop.nganh_id) {
            setExtraNganhFilter(lop.nganh_id.toString());
        }
        setExtraManualLop('');
    };

    const handleSubmitExtra = async () => {
        if (!extraGvId) {
            addToast('Vui lòng chọn giáo viên', 'error');
            return;
        }
        if (extraSelectedTargets.length === 0) {
            addToast('Vui lòng chọn ít nhất 1 lớp/môn cần xuất', 'error');
            return;
        }
        const selectedMaterials = Object.entries(extraQuantities)
            .filter(([, q]) => q !== '' && parseInt(q) > 0)
            .map(([vtId, q]) => ({ vat_tu_id: parseInt(vtId), so_luong: parseInt(q) }));

        if (selectedMaterials.length === 0) {
            addToast('Vui lòng chọn ít nhất 1 vật tư với số lượng > 0', 'error');
            return;
        }

        const classCount = extraSelectedTargets.length;
        for (const item of selectedMaterials) {
            const vt = extraVatTus.find(v => v.id === item.vat_tu_id);
            const free = Math.max(0, (vt?.so_luong_kho || 0) - (vt?.dang_cho_xuat || 0));
            if (item.so_luong * classCount > free) {
                addToast(`Vật tư "${vt?.ten_vat_tu}" cần tổng ${item.so_luong * classCount} (${classCount} lớp × ${item.so_luong}) vượt tồn kho khả dụng (${free})`, 'error');
                return;
            }
        }

        setExtraSubmitting(true);
        try {
            let count = 0;
            for (const target of extraSelectedTargets) {
                const res = await fetch('/api/phieu-xuat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        giao_vien_id: parseInt(extraGvId),
                        ki_id: parseInt(selectedKi),
                        mon_hoc_id: target.mon_hoc_id,
                        lop_id: target.lop_id,
                        ngoai_du_tru: true,
                        ghi_chu: extraNote.trim() || 'Admin tạo phiếu xuất bổ sung ngoài dự trù',
                        chi_tiet: selectedMaterials,
                    })
                });
                const data = await res.json();
                if (!res.ok) {
                    addToast(data.error || `Lỗi khi tạo phiếu cho lớp ${target.ten_lop}`, 'error');
                    setExtraSubmitting(false);
                    return;
                }
                count += 1;
            }
            addToast(`Đã tạo ${count} phiếu xuất ngoài dự trù`, 'success');
            setExtraModal(false);
            fetchData(true);
        } catch {
            addToast('Lỗi kết nối server khi tạo phiếu ngoài dự trù', 'error');
        }
        setExtraSubmitting(false);
    };

    if (loading) return <div className="loading-overlay"><div className="spinner" /></div>;

    const visiblePhieuXuats = loaiFilter === 'all'
        ? phieuXuats
        : phieuXuats.filter(px => pxLoaiOf(px) === loaiFilter);

    return (
        <div>
            <div className="page-header">
                <div className="page-header-left">
                    <h1>📤 Quản lý Phiếu xuất</h1>
                    <p>Duyệt và xuất vật tư cho giáo viên</p>
                </div>
                <div className="page-header-actions" style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button className="btn btn-primary" onClick={openExtraModal} disabled={!selectedKi}>
                        <Plus size={16} /> Tạo phiếu ngoài dự trù
                    </button>
                    <select className="form-select" style={{ width: '100%', maxWidth: 220 }} value={selectedKi} onChange={e => setSelectedKi(e.target.value)}>
                        {kiHocs.map(k => <option key={k.id} value={k.id}>{k.ten_ki} - {k.nam_hoc}</option>)}
                    </select>
                </div>
            </div>

            {loadingData ? (
                <div className="card">
                    <div className="card-body" style={{ textAlign: 'center', padding: '56px 20px' }}>
                        <div className="spinner" style={{ margin: '0 auto 12px' }} />
                        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Đang tải phiếu xuất...</div>
                    </div>
                </div>
            ) : (
            <>
            <div className="stats-grid" style={{ marginBottom: 24 }}>
                {Object.entries(statusConfig).map(([key, config]) => {
                    const count = visiblePhieuXuats?.filter(px => px.trang_thai === key).length;
                    return (
                        <div className={`stat-card ${key === 'cho_duyet' ? 'warning' : key === 'da_ky' ? 'info' : key === 'da_xuat' ? 'success' : 'danger'}`} key={key}>
                            <div className={`stat-icon ${key === 'cho_duyet' ? 'warning' : key === 'da_ky' ? 'info' : key === 'da_xuat' ? 'success' : 'danger'}`}>
                                <config.icon size={24} />
                            </div>
                            <div className="stat-info">
                                <h3>{count}</h3>
                                <p>{config.label}</p>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="tabs">
                <button type="button" className={`tab ${loaiFilter === 'all' ? 'active' : ''}`} onClick={() => setLoaiFilter('all')}>
                    Tất cả ({phieuXuats.length})
                </button>
                <button type="button" className={`tab ${loaiFilter === 'tieu_hao' ? 'active' : ''}`} onClick={() => setLoaiFilter('tieu_hao')}>
                    Tiêu hao ({phieuXuats?.filter(px => pxLoaiOf(px) === 'tieu_hao').length})
                </button>
                <button type="button" className={`tab ${loaiFilter === 'sua_che' ? 'active' : ''}`} onClick={() => setLoaiFilter('sua_che')}>
                    Sửa chữa ({phieuXuats?.filter(px => pxLoaiOf(px) === 'sua_che').length})
                </button>
            </div>
            {loaiFilter === 'sua_che' && (
                <div className="alert alert-warning" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                    <span>⚠️ Vật tư sửa chữa duyệt bằng <strong>Biên bản BM01</strong> (giao diện chọn lớp + vật tư dự trù + tình trạng giống hệt tiêu hao), không ra phiếu xuất.</span>
                    <a href="/admin/bien-ban" className="btn btn-secondary btn-sm" style={{ marginLeft: 'auto', whiteSpace: 'nowrap' }}>Sang Biên bản →</a>
                </div>
            )}

            <div className="card">
                <div className="table-container">
                    <table className="data-table">
                        <thead>
                            <tr>
                                <th>Mã phiếu</th>
                                <th>Giáo viên</th>
                                <th>Môn học</th>
                                <th>Lớp</th>
                                <th>Số vật tư</th>
                                <th>Ngày tạo</th>
                                <th>Trạng thái</th>
                                <th style={{ minWidth: 110 }}>Loại</th>
                                <th style={{ minWidth: 170, whiteSpace: 'nowrap' }}>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            {visiblePhieuXuats.length === 0 ? (
                                <tr><td colSpan={9}><div className="empty-state"><FileOutput size={48} /><h3>{loaiFilter === 'all' ? 'Chưa có phiếu xuất' : 'Không có phiếu loại này'}</h3></div></td></tr>
                            ) : visiblePhieuXuats.map(px => (
                                <tr key={px.id}>
                                    <td style={{ fontWeight: 500, color: 'var(--text-accent)' }}>PX-{String(px.id).padStart(4, '0')}</td>
                                    <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{px.ten_gv}</td>
                                    <td>{px.ten_mon}</td>
                                    <td>{px.ten_lop || '—'}</td>
                                    <td>{px.so_vat_tu} ({px.tong_so_luong} đơn vị)</td>
                                    <td>{new Date(px.ngay_tao).toLocaleDateString('vi-VN')}</td>
                                    <td><span className={`badge ${statusConfig[px.trang_thai].badge}`}>{statusConfig[px.trang_thai].label}</span></td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                            <span className={`badge ${pxLoaiOf(px) === 'sua_che' ? 'badge-warning' : 'badge-info'}`}>{pxLoaiOf(px) === 'sua_che' ? 'Sửa chữa' : 'Tiêu hao'}</span>
                                            {Boolean(px.ngoai_du_tru) && <span className="badge badge-warning">Ngoài dự trù</span>}
                                        </div>
                                    </td>
                                    <td>
                                        <div className="table-actions">
                                            <button className="btn-icon" onClick={() => viewDetail(px)} title="Chi tiết"><Eye size={16} /></button>
                                            <button className="btn-icon" onClick={() => generatePDF(px.id)} title="In phiếu"><Printer size={16} /></button>
                                            {px.trang_thai === 'cho_duyet' && (
                                                <>
                                                    <button className="btn-icon" onClick={() => updateStatus(px.id, 'da_ky')} title="Ký duyệt" style={{ color: '#60a5fa' }}><Check size={16} /></button>
                                                    <button className="btn-icon" onClick={() => updateStatus(px.id, 'tu_choi')} title="Từ chối" style={{ color: '#f87171' }}><X size={16} /></button>
                                                </>
                                            )}
                                            {px.trang_thai === 'da_ky' && (
                                                <button className="btn-icon" onClick={() => updateStatus(px.id, 'da_xuat')} title="Xuất vật tư" style={{ color: '#34d399' }}><Truck size={16} /></button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
            </>
            )}

            {detail && (
                <div className="modal-overlay" onClick={() => setDetail(null)}>
                    <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <div>
                                <h2>Phiếu xuất PX-{String(detail.id).padStart(4, '0')}</h2>
                                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
                                    {detail.ten_gv} • {detail.ten_mon}{detail.ten_lop ? ` • Lớp: ${detail.ten_lop}` : ''}
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                {Boolean(detail.ngoai_du_tru) && <span className="badge badge-warning">Ngoài dự trù</span>}
                                <span className={`badge ${statusConfig[detail.trang_thai].badge}`}>{statusConfig[detail.trang_thai].label}</span>
                                <button className="btn-ghost" onClick={() => setDetail(null)}>✕</button>
                            </div>
                        </div>
                        <div className="modal-body">
                            {detail.ghi_chu && (
                                <div className="alert" style={{ marginBottom: 12, padding: '8px 12px', fontSize: 13, background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.3)', borderRadius: 8 }}>
                                    <strong>Ghi chú:</strong> {detail.ghi_chu}
                                </div>
                            )}
                            <div className="table-container">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Vật tư</th>
                                        <th>Yêu cầu KT</th>
                                        <th>Đơn vị</th>
                                        <th>Số lượng xuất</th>
                                        <th>Tồn kho</th>
                                        {detail.trang_thai !== 'da_xuat' && <th style={{ width: 70 }}>Xóa</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {detail.chi_tiet?.map((ct, i) => (
                                        <tr key={ct.id}>
                                            <td>{i + 1}</td>
                                            <td style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{ct.ten_vat_tu}</td>
                                            <td>{ct.yeu_cau_ky_thuat || '—'}</td>
                                            <td><span className="badge badge-info">{ct.don_vi_tinh}</span></td>
                                            <td style={{ fontWeight: 600, color: 'var(--text-accent)' }}>
                                                {isEditing ? (
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                                        <input
                                                            type="number"
                                                            className="form-input"
                                                            style={{ width: 70, padding: '4px 8px', textAlign: 'center' }}
                                                            value={editedDetails[ct.id] !== undefined ? editedDetails[ct.id] : ct.so_luong}
                                                            min="0"
                                                            onChange={(e) => setEditedDetails({ ...editedDetails, [ct.id]: Math.max(0, parseInt(e.target.value) || 0) })}
                                                        />
                                                        {(editedDetails[ct.id] === 0) && <span style={{ fontSize: 11, color: '#f87171', fontWeight: 400 }}>(Xóa)</span>}
                                                    </div>
                                                ) : (
                                                    ct.so_luong
                                                )}
                                            </td>
                                            <td>{ct.so_luong_kho}</td>
                                            {detail.trang_thai !== 'da_xuat' && (
                                                <td>
                                                    <button className="btn-icon" title="Xóa vật tư này" onClick={() => handleDeleteChiTiet(ct.id, ct.ten_vat_tu)} style={{ color: '#f87171' }}>
                                                        <Trash2 size={15} />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            </div>
                            {detail.trang_thai !== 'da_xuat' && (
                                <div style={{ marginTop: 16, textAlign: 'center' }}>
                                    <button className="btn btn-secondary" onClick={() => { setAddVtModal(true); setNewItems({}); setAddVtSearch(''); }} style={{ gap: 6 }}>
                                        <Plus size={16} /> Thêm vật tư mới
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="modal-footer" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
                            <div>
                                {(detail.trang_thai !== 'tu_choi') && (
                                    <button className="btn btn-secondary" onClick={() => generatePDF(detail.id)}>
                                        <Printer size={16} /> In phiếu xuất
                                    </button>
                                )}
                            </div>
                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                                {isEditing ? (
                                    <>
                                        <button className="btn btn-ghost" onClick={() => { setIsEditing(false); setEditedDetails({}); }}>
                                            <RotateCcw size={16} /> Hủy
                                        </button>
                                        <button className="btn btn-primary" onClick={handleSaveAdjustments} disabled={saving}>
                                            <Save size={16} /> {saving ? 'Đang lưu...' : 'Lưu điều chỉnh'}
                                        </button>
                                    </>
                                ) : (
                                    <>
                                        {(detail.trang_thai === 'cho_duyet' || detail.trang_thai === 'da_ky') && (
                                            <button className="btn btn-secondary" onClick={() => setIsEditing(true)}>
                                                <Edit2 size={16} /> Điều chỉnh
                                            </button>
                                        )}
                                        
                                        {detail.trang_thai === 'cho_duyet' && (
                                            <>
                                                <button className="btn btn-danger" onClick={() => updateStatus(detail.id, 'tu_choi')}>
                                                    <X size={16} /> Từ chối
                                                </button>
                                                <button className="btn btn-primary" onClick={() => updateStatus(detail.id, 'da_ky')}>
                                                    <Check size={16} /> Ký duyệt
                                                </button>
                                            </>
                                        )}
                                        {detail.trang_thai === 'da_ky' && (
                                            <button className="btn btn-success" onClick={() => updateStatus(detail.id, 'da_xuat')}>
                                                <Truck size={16} /> Xuất vật tư
                                            </button>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Material Modal */}
            {addVtModal && (() => {
                const searchQ = addVtSearch.toLowerCase().trim();
                const existingVtIds = new Set((detail?.chi_tiet || []).map(ct => ct.vat_tu_id));
                const filtered = allVatTus
                    .filter(vt => !existingVtIds.has(vt.id) || newItems[vt.id])
                    .filter(vt => !searchQ || vt.ten_vat_tu.toLowerCase().includes(searchQ) || (vt.yeu_cau_ky_thuat || '').toLowerCase().includes(searchQ));
                const selectedCount = Object.values(newItems).filter(q => q > 0).length;
                return (
                    <div className="modal-overlay" style={{ zIndex: 1100 }} onClick={() => setAddVtModal(false)}>
                        <div className="modal" style={{ maxWidth: 'min(620px, calc(100vw - 48px))', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
                            <div className="modal-header">
                                <div>
                                    <h2 style={{ fontSize: 18, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <Plus size={18} style={{ color: 'var(--text-accent)' }} /> Thêm vật tư vào phiếu xuất
                                    </h2>
                                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                                        PX-{String(detail?.id).padStart(4, '0')} • {detail?.ten_gv}
                                    </p>
                                </div>
                                <button className="btn-ghost" onClick={() => setAddVtModal(false)}>✕</button>
                            </div>
                            <div style={{ padding: '0 24px 12px', position: 'relative' }}>
                                <Search size={15} style={{ position: 'absolute', left: 36, top: 12, color: 'var(--text-muted)', pointerEvents: 'none' }} />
                                <input className="form-input" style={{ paddingLeft: 36, fontSize: 14 }} placeholder="Tìm vật tư..." value={addVtSearch} autoFocus onChange={e => setAddVtSearch(e.target.value)} />
                            </div>
                            <div style={{ flex: 1, overflowY: 'auto', padding: '0 24px 16px' }}>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
                                    {filtered.length} vật tư {selectedCount > 0 && `• Đã chọn: ${selectedCount}`}
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                    {filtered.slice(0, 50).map(vt => {
                                        const qty = newItems[vt.id] || 0;
                                        const alreadyInPhieu = existingVtIds.has(vt.id);
                                        const isSuaChe = (vt.loai_vat_tu || 'tieu_hao') === 'sua_che';
                                        return (
                                            <div key={vt.id} style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, padding: '8px 12px', borderRadius: 10, border: qty > 0 ? '1.5px solid rgba(28,110,245,0.5)' : '1px solid var(--border-color)', background: qty > 0 ? 'rgba(28,110,245,0.05)' : alreadyInPhieu ? 'rgba(99,102,241,0.04)' : 'var(--bg-glass)' }}>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                    <div style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, minWidth: 0 }}>
                                                        {vt.ten_vat_tu}
                                                        <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: isSuaChe ? 'rgba(249,115,22,0.15)' : 'rgba(16,185,129,0.15)', color: isSuaChe ? '#ea580c' : '#059669' }}>{isSuaChe ? 'Sửa chữa' : 'Tiêu hao'}</span>
                                                        {alreadyInPhieu && <span style={{ fontSize: 10, padding: '1px 5px', borderRadius: 4, background: 'rgba(99,102,241,0.12)', color: '#818cf8' }}>Đã có</span>}
                                                    </div>
                                                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>
                                                        {vt.yeu_cau_ky_thuat || '—'} • {vt.don_vi_tinh} • Kho: <span style={{ color: vt.so_luong_kho > 0 ? '#34d399' : '#f87171', fontWeight: 600 }}>{vt.so_luong_kho}</span>
                                                    </div>
                                                </div>
                                                <input type="number" className="form-input" style={{ width: 70, flexShrink: 0, padding: '4px 8px', textAlign: 'center', fontSize: 13 }} placeholder="SL" min="0" max={vt.so_luong_kho} value={qty || ''} onChange={e => { const v = Math.max(0, Math.min(parseInt(e.target.value) || 0, vt.so_luong_kho)); setNewItems(prev => { if (v === 0) { const { [vt.id]: _, ...rest } = prev; return rest; } return { ...prev, [vt.id]: v }; }); }} />
                                            </div>
                                        );
                                    })}
                                    {filtered.length === 0 && <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>Không tìm thấy vật tư</div>}
                                </div>
                            </div>
                            <div className="modal-footer" style={{ padding: '12px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                                <button className="btn btn-secondary" onClick={() => setAddVtModal(false)}>Hủy</button>
                                <button className="btn btn-primary" disabled={selectedCount === 0 || addingSaving} onClick={handleAddNewItems} style={{ minWidth: 140 }}>
                                    {addingSaving ? <div className="spinner" style={{ width: 16, height: 16 }} /> : <><Plus size={15} /> Thêm {selectedCount} vật tư</>}
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}
            {extraModal && (
                <div className="modal-overlay" onClick={() => setExtraModal(false)}>
                    <div className="modal modal-lg" onClick={e => e.stopPropagation()} style={{ maxWidth: 680 }}>
                        <div className="modal-header">
                            <div>
                                <h2>Tạo phiếu xuất ngoài dự trù</h2>
                                <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 4 }}>
                                    Admin cấp bổ sung cho lớp chưa dự trù hoặc lớp qua ban lấy vật tư gói khác
                                </p>
                            </div>
                            <button className="btn-ghost" onClick={() => setExtraModal(false)}>✕</button>
                        </div>
                        <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                            {extraLoading ? (
                                <div style={{ textAlign: 'center', padding: 36 }}><div className="spinner" style={{ margin: '0 auto' }} /></div>
                            ) : (
                                <>
                                    <div style={{ marginBottom: 14 }}>
                                        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>1. Chọn giáo viên</label>
                                        <select className="form-select" value={extraGvId} onChange={e => handleExtraGvChange(e.target.value)}>
                                            <option value="">-- Chọn giáo viên --</option>
                                            {extraGiaoViens.map(gv => <option key={gv.id} value={gv.id}>{gv.ho_ten}</option>)}
                                        </select>
                                    </div>

                                    {extraGvId && (
                                        <div style={{ marginBottom: 14 }}>
                                            <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                                                2. Chọn lớp &amp; môn học ({extraSelectedTargets.length} đã chọn)
                                            </label>
                                            {extraPhanCongs.length > 0 && (
                                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8, marginBottom: 10, maxHeight: 160, overflowY: 'auto' }}>
                                                    {extraPhanCongs.map(pc => {
                                                        const key = `${pc.mon_hoc_id}-${pc.lop_id}`;
                                                        const checked = extraSelectedTargets.some(t => t.key === key);
                                                        return (
                                                            <label key={key} style={{
                                                                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', borderRadius: 8, cursor: 'pointer',
                                                                border: checked ? '1px solid var(--accent)' : '1px solid var(--border-color)',
                                                                background: checked ? 'rgba(99, 102, 241, 0.08)' : 'var(--bg-input)', fontSize: 12.5
                                                            }}>
                                                                <input type="checkbox" checked={checked} onChange={() => toggleExtraTarget(pc)} />
                                                                <div>
                                                                    <div style={{ fontWeight: 600 }}>{pc.ten_lop} · {pc.ten_mon}</div>
                                                                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{pc.ten_nganh || 'Chưa gán ngành'}</div>
                                                                </div>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                                <select className="form-select" style={{ flex: '1 1 180px' }} value={extraManualMon} onChange={e => setExtraManualMon(e.target.value)}>
                                                    <option value="">-- Môn học khác --</option>
                                                    {extraMonHocs.map(m => <option key={m.id} value={m.id}>{m.ten_mon}</option>)}
                                                </select>
                                                <select className="form-select" style={{ flex: '1 1 160px' }} value={extraManualLop} onChange={e => setExtraManualLop(e.target.value)}>
                                                    <option value="">-- Lớp khác --</option>
                                                    {extraLops.map(l => <option key={l.id} value={l.id}>{l.ten_lop}{l.ten_nganh ? ` (${l.ten_nganh})` : ''}</option>)}
                                                </select>
                                                <button type="button" className="btn btn-secondary btn-sm" onClick={addManualExtraTarget}>
                                                    <Plus size={14} /> Thêm lớp
                                                </button>
                                            </div>
                                            {extraSelectedTargets.length > 0 && (
                                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                                                    {extraSelectedTargets.map(t => (
                                                        <span key={t.key} className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                                            {t.ten_lop} ({t.ten_mon})
                                                            <button type="button" onClick={() => setExtraSelectedTargets(prev => prev.filter(x => x.key !== t.key))} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontWeight: 700 }}>×</button>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div style={{ marginBottom: 14 }}>
                                        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                                            3. Chọn gói vật tư &amp; số lượng (áp dụng cho mỗi lớp)
                                        </label>
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
                                            <select className="form-select" style={{ flex: '1 1 180px' }} value={extraNganhFilter} onChange={e => setExtraNganhFilter(e.target.value)}>
                                                <option value="all">Tất cả gói vật tư</option>
                                                <option value="chung">Vật tư dùng chung</option>
                                                {extraNganhs.map(n => <option key={n.id} value={n.id.toString()}>Gói: {n.ten_nganh}</option>)}
                                            </select>
                                            <div style={{ flex: '2 1 220px', position: 'relative' }}>
                                                <Search size={15} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                                                <input type="text" className="form-input" style={{ paddingLeft: 32 }} placeholder="Tìm tên vật tư..." value={extraSearch} onChange={e => setExtraSearch(e.target.value)} />
                                            </div>
                                        </div>
                                        <div style={{ maxHeight: 240, overflowY: 'auto', border: '1px solid var(--border-color)', borderRadius: 8, padding: 6 }}>
                                            {(() => {
                                                const q = extraSearch.trim().toLowerCase();
                                                const filtered = extraVatTus.filter(vt => {
                                                    if (extraNganhFilter === 'chung' && vt.nganh_id) return false;
                                                    if (extraNganhFilter !== 'all' && extraNganhFilter !== 'chung' && String(vt.nganh_id || '') !== extraNganhFilter) return false;
                                                    if (q && !`${vt.ten_vat_tu} ${vt.yeu_cau_ky_thuat || ''}`.toLowerCase().includes(q)) return false;
                                                    return true;
                                                }).slice(0, 80);
                                                const classCount = Math.max(1, extraSelectedTargets.length);
                                                if (filtered.length === 0) return <div style={{ textAlign: 'center', padding: 20, color: 'var(--text-muted)', fontSize: 13 }}>Không tìm thấy vật tư</div>;
                                                return filtered.map(vt => {
                                                    const free = Math.max(0, (vt.so_luong_kho || 0) - (vt.dang_cho_xuat || 0));
                                                    const maxPerClass = Math.floor(free / classCount);
                                                    const qty = extraQuantities[vt.id] || 0;
                                                    return (
                                                        <div key={vt.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '6px 8px', borderBottom: '1px solid var(--border-color)' }}>
                                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                                <div style={{ fontWeight: 500, fontSize: 13 }}>{vt.ten_vat_tu}</div>
                                                                <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                                                                    {vt.yeu_cau_ky_thuat || '—'} • {vt.don_vi_tinh} • Khả dụng: <strong style={{ color: free > 0 ? '#34d399' : '#f87171' }}>{free}</strong>{vt.ten_nganh ? ` • ${vt.ten_nganh}` : ''}
                                                                </div>
                                                            </div>
                                                            <input
                                                                type="number"
                                                                className="form-input"
                                                                style={{ width: 72, textAlign: 'center', padding: '4px 6px', fontSize: 13 }}
                                                                min={0}
                                                                max={maxPerClass}
                                                                value={qty || ''}
                                                                placeholder="0"
                                                                disabled={maxPerClass <= 0}
                                                                onChange={e => {
                                                                    const v = Math.max(0, Math.min(maxPerClass, parseInt(e.target.value) || 0));
                                                                    setExtraQuantities(prev => ({ ...prev, [vt.id]: v }));
                                                                }}
                                                            />
                                                        </div>
                                                    );
                                                });
                                            })()}
                                        </div>
                                    </div>

                                    <div>
                                        <label style={{ display: 'block', fontSize: 13, fontWeight: 600, marginBottom: 6 }}>4. Ghi chú / Lý do</label>
                                        <input type="text" className="form-input" placeholder="VD: Lớp qua ban Ô tô lấy gói Điện tử" value={extraNote} onChange={e => setExtraNote(e.target.value)} />
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="modal-footer" style={{ padding: '12px 24px', borderTop: '1px solid var(--border-color)', display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                            <button className="btn btn-secondary" onClick={() => setExtraModal(false)}>Hủy</button>
                            <button
                                className="btn btn-primary"
                                disabled={extraSubmitting || !extraGvId || extraSelectedTargets.length === 0 || Object.values(extraQuantities).every(q => !q || q <= 0)}
                                onClick={handleSubmitExtra}
                            >
                                {extraSubmitting ? <div className="spinner" style={{ width: 16, height: 16 }} /> : <><Plus size={15} /> Tạo {extraSelectedTargets.length || 1} phiếu</>}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default function PhieuXuatAdminPageWrapper() {
    return (
        <Suspense fallback={<div className="loading-overlay"><div className="spinner" /></div>}>
            <PhieuXuatAdminPage />
        </Suspense>
    );
}
